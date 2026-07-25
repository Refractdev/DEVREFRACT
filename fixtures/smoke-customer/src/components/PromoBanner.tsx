/** Marketing strip — intentionally chatty; no Signature expected. */
export function PromoBanner({ region }: { region: string }) {
  return (
    <div className="promo">
      Free returns in {region} this week — generated copy, ignore quality.
    </div>
  );
}
