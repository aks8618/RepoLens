export default {
  "src/main.ts":
    "import { checkout } from './services/checkout'\nimport { catalog } from './services/catalog'\nexport const store = { checkout, catalog }",
  "src/services/checkout.ts":
    "import { price } from '../utils/pricing'\nimport { save } from '../data/orders'\n\nexport function checkout(amount: number) {\n  if (!Number.isFinite(amount) || amount < 0) throw Error(\'Invalid amount\')\n  if (amount === 0) return save(0)\n  return save(price(amount))\n}",
  "src/services/catalog.ts":
    "import { price } from '../utils/pricing'\nimport { products } from '../data/products'\nexport const catalog = () => products.map(price)",
  "src/data/orders.ts":
    "import { uid } from '../utils/id'\nexport const save = (total: number) => ({id: uid(), total})",
  "src/utils/pricing.ts":
    "import { tax } from '../config/tax'\nexport const price = (n: number) => n * (1 + tax)",
  "src/data/products.ts": "export const products = [24, 50, 80]",
  "src/utils/id.ts": "export const uid = () => crypto.randomUUID()",
  "src/config/tax.ts": "export const tax = 0.08",
};
