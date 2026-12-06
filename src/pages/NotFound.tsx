import { Button } from "../components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="inline-block rounded-full bg-gold px-4 py-1 text-sm font-bold">404</p>
      <h1 className="mt-5 font-display text-4xl font-semibold tracking-[-0.04em] text-ink">This page isn’t a thing we make.</h1>
      <Button to="/shop" variant="dark" className="mt-8">
        Go to the shop
      </Button>
    </div>
  );
}
