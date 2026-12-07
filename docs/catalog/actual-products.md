# Phase 2.1 actual catalog

The approved development catalog contains exactly five active products. Prices are fixed 10 ml Wira Fragrance selling prices and must not be changed during this phase.

| Product | Slug | 10 ml price | Research source | Image status |
|---|---|---:|---|---|
| Rasasi Hawas Ice | `rasasi-hawas-ice-edp` | 30,000 MMK | [Rasasi official product page](https://rasasionline.com/collections/long-lasting-perfumes/products/hawas-ice) | Local development packshot: `public/products/rasasi-hawas-ice-edp.jpg` |
| Afnan 9 PM | `afnan-9pm-edp` | 36,000 MMK | [Afnan official product page](https://afnan.com/products/9-pm) | Local development packshot: `public/products/afnan-9pm-edp.jpg` |
| Versace Eros Flame | `versace-eros-flame-edp` | 45,000 MMK | [Versace manufacturer product page](https://www.versace.com/us/en/men/accessories/fragrances-body-care/eros-flame/SET_Fragrances_ErosFlame.html) | Local development packshot: `public/products/versace-eros-flame-edp.jpg` |
| YSL Y Eau de Parfum | `ysl-y-edp` | 63,000 MMK | [YSL official product page](https://www.yslbeauty.com/int/fragrance/fragrance-for-him/y/y--eau-de-parfum/3614272050358.html) and [supplementary note reference](https://www.fragrantica.com/perfume/Yves-Saint-Laurent/Y-Eau-de-Parfum-50757.html) | Local development packshot: `public/products/ysl-y-edp.jpg` |
| JPG Le Male Le Parfum | `jpg-le-male-le-parfum` | 60,000 MMK | [Jean Paul Gaultier manufacturer product page](https://www.jeanpaulgaultier.com/ww/en/p/range-le-male/le-male-le-parfum-eau-de-parfum-intense-000000000065156533) | Local development packshot: `public/products/jpg-le-male-le-parfum.jpg` |

The complete database import input, including note pyramids, Myanmar descriptions, suitability, occasions, weather recommendations and source URLs, is [`src/features/catalog/data/actual-products.ts`](../../src/features/catalog/data/actual-products.ts). Neon PostgreSQL is the runtime source of truth; the import file is not read by the storefront.

The development storefront now uses local square packshots so the catalog can be reviewed in the requested bottle-card layout without a runtime dependency on third-party image hosts. These files are development references sourced from the product pages/listings above; the owner must confirm usage permission or replace them with supplied assets before production publication. The bottle reference does not change the purchased item: every product is a 10 ml decant.

YSL Y EDP is provisional pending owner confirmation. Stock quantities were not supplied. Newly created development records use 10 units each only as temporary local/testing fixtures; every quantity must be confirmed before real customer ordering.
