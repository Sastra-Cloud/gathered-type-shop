import { catalog, publicProduct } from "@/server/commerce";
import { storefrontChannel } from "@/server/storefront-channel";
import { getStorefrontLocale } from "@/server/storefront-localization";
import { LocalizedStorefront } from "@/components/localized-storefront";
import { Footer } from "@/components/shop";
import { Header } from "@/components/header";
import { Checkout } from "@/components/checkout";
import { shopPickupContact } from "@/server/receipts";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const code = (await params).locale;
  const display = getStorefrontLocale(code);
  const locale = display?.channel || storefrontChannel(code);
  const [books, pickup] = await Promise.all([catalog(), shopPickupContact()]);
  const products = books.map((p) => publicProduct({ ...p, ...p.localePolicies?.[locale] }));
  if (display)
    return (
      <LocalizedStorefront locale={display}>
        <div className="checkout-page">
          <Checkout
            products={products}
            locale={locale}
            display={display}
            pickup={pickup}
          />
        </div>
      </LocalizedStorefront>
    );
  return (
    <div lang={locale}>
      <Header locale={locale} beta={process.env.APP_ENV !== "production"} />
      <main id="main" className="checkout-page">
        <Checkout products={products} locale={locale} pickup={pickup} />
      </main>
      <Footer locale={locale} />
    </div>
  );
}
