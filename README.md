# Splitza — Subscription Cost-Sharing Platform

**Live:** https://www.splitza.in

Splitza is a mobile-first marketplace for sharing subscription costs. Hosts list open seats on plans like Netflix, Spotify and Canva, and members join a seat instead of paying for a full subscription alone.

## What it does

- Hosts create pools for a subscription and open seats to members
- Members discover pools and join an open seat
- Payments run through **Razorpay escrow (test mode)** — member money is held safely and hosts are paid out weekly, so nobody has to chase anyone for money
- **Real-time pool chat** (WebSockets) so hosts and members can coordinate inside each pool

## Tech stack

- **Frontend:** Next.js, Tailwind CSS, GSAP animations — deployed on Vercel
- **Backend:** Node.js / Express — deployed on Render, Git-based CI/CD
- **Payments:** Razorpay escrow with scheduled host payouts
- **Realtime:** WebSockets for in-pool chat

## Status

Live and in active development.
