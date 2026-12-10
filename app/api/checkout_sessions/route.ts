import { NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { getSession } from "@/lib/core/server"
import { getPremiumById } from "@/lib/actions/premium"
import { allowedOrigins } from "@/lib/origins"

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("host")
  if (!origin || !allowedOrigins.includes(origin) || new URL(origin).host !== host) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 })
  }
  const userSession = await getSession()
  const user = userSession?.user

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before upgrading." },
      { status: 401 }
    )
  }

  if (user.role !== "student" && user.role !== "tutor") {
    return NextResponse.json(
      { error: "This plan is only for students and tutors." },
      { status: 403 }
    )
  }

  try {
    if (await getPremiumById(user.id)) {
      return NextResponse.redirect(new URL("/pricing?checkout=already-pro", origin), 303)
    }
  } catch {
    // Do not create a checkout when the user's current plan cannot be verified.
    return NextResponse.redirect(new URL("/pricing?checkout=plan-unavailable", origin), 303)
  }

  try {
    // Select price according to logged-in user's role
    const priceId =
      user.role === "student"
        ? process.env.STRIPE_STUDENT_PRICE_ID
        : process.env.STRIPE_TUTOR_PRICE_ID

    if (!priceId) {
      throw new Error("Stripe Price ID is missing")
    }

    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],

      mode: "payment",

      metadata: {
        userId: user.id,
        role: user.role,
        plan: "pro",
      },

      customer_email: user.email,

      success_url: `${origin}/pricing/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${origin}/pricing?canceled=1`,

      integration_identifier: "mentorlagbe_web_001",
    })

    if (!session.url) {
      throw new Error("Checkout URL is unavailable")
    }

    return NextResponse.redirect(session.url, 303)
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))

    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
