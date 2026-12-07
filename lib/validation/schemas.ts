import { z } from "zod";
import {
  amountSchema,
  currencySchema,
  isoDateSchema,
  positiveAmountSchema,
  rateSchema,
  uuidSchema,
} from "@/lib/validation/money";
import { isPlausiblePhone } from "@/lib/phone";

/** Esquemas Zod de todas las entidades. Se validan en cliente Y servidor. */

// ------------------------------------------------------------
// Producto
// ------------------------------------------------------------
export const movementSchema = z.enum(["automatico", "manual", "cuarzo", "solar", "otro"]);

export const productStatusSchema = z.enum([
  "disponible",
  "reservado",
  "vendido",
  "en_reparacion",
  "no_publicado",
  "archivado",
]);

export const productCategorySchema = z.enum(["reloj", "accesorio"]);

/** catálogo: solo se muestra · consultar: botón de consulta · comprar: compra online. */
export const productSaleModeSchema = z.enum(["catalogo", "consultar", "comprar"]);

const optionalTrimmed = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

export const productSchema = z
  .object({
    category: productCategorySchema.default("reloj"),
    name: z.string().trim().min(2, "El nombre es obligatorio.").max(200),
    brand: z.string().trim().min(1, "La marca es obligatoria.").max(100),
    model: z.string().trim().max(100).default(""),
    reference_number: optionalTrimmed,
    serial_number: optionalTrimmed,
    year_approx: z.coerce
      .number()
      .int()
      .min(1800, "Año fuera de rango.")
      .max(2100, "Año fuera de rango.")
      .nullable()
      .optional(),
    movement: movementSchema.default("automatico"),
    case_material: optionalTrimmed,
    strap_material: optionalTrimmed,
    diameter_mm: z.coerce.number().positive().max(100).nullable().optional(),
    water_resistance: optionalTrimmed,
    gender: optionalTrimmed,
    condition: z.string().trim().max(300).default(""),
    includes_box: z.coerce.boolean().default(false),
    includes_documentation: z.coerce.boolean().default(false),
    includes_accessories: optionalTrimmed,
    public_description: z.string().trim().max(5000).default(""),
    internal_notes: z
      .string()
      .trim()
      .max(5000)
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    is_featured: z.coerce.boolean().default(false),
    is_new: z.coerce.boolean().default(false),
    sale_mode: productSaleModeSchema.default("consultar"),
    stock_quantity: z.coerce.number().int().min(0).nullable().optional(),
  })
  .transform((data) => ({
    ...data,
    // Un reloj nunca tiene cantidad; un accesorio siempre la necesita.
    stock_quantity: data.category === "accesorio" ? (data.stock_quantity ?? 0) : null,
  }));

export type ProductInput = z.infer<typeof productSchema>;

// ------------------------------------------------------------
// Variantes de un accesorio (ancho, material, color) y compatibilidad
// ------------------------------------------------------------
const variantText = z
  .string()
  .trim()
  .max(60)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

export const variantRowSchema = z.object({
  id: uuidSchema.nullable().optional(),
  width_mm: z.coerce.number().positive().max(60).nullable().optional(),
  material: variantText,
  color: variantText,
  sku: variantText,
  stock_quantity: z.coerce.number().int().min(0).max(100000),
  price_usd: z.coerce.number().min(0).max(1000000).nullable().optional(),
  is_active: z.coerce.boolean().default(true),
});

export const variantsSaveSchema = z.object({
  product_id: uuidSchema,
  rows: z.array(variantRowSchema).max(300),
});

export type VariantRowInput = z.infer<typeof variantRowSchema>;

export const compatibilitySaveSchema = z.object({
  product_id: uuidSchema,
  items: z
    .array(
      z.object({
        brand: z.string().trim().min(1).max(60),
        model: variantText,
      })
    )
    .max(200),
});

// ------------------------------------------------------------
// Compra
// ------------------------------------------------------------
export const purchaseSchema = z.object({
  product_id: uuidSchema,
  purchase_date: isoDateSchema,
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  supplier_id: uuidSchema.nullable().optional(),
  payment_method: optionalTrimmed,
  notes: optionalTrimmed,
});

export type PurchaseInput = z.infer<typeof purchaseSchema>;

// ------------------------------------------------------------
// Costo de producto
// ------------------------------------------------------------
export const productCostSchema = z.object({
  product_id: uuidSchema,
  category_id: uuidSchema,
  description: z.string().trim().max(300).default(""),
  cost_date: isoDateSchema,
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  supplier_id: uuidSchema.nullable().optional(),
  payment_method: optionalTrimmed,
  due_date: isoDateSchema.nullable().optional(),
  notes: optionalTrimmed,
});

export type ProductCostInput = z.infer<typeof productCostSchema>;

// ------------------------------------------------------------
// Precio de lista
// ------------------------------------------------------------
export const listingPriceSchema = z.object({
  product_id: uuidSchema,
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  rate_date: isoDateSchema,
});

export type ListingPriceInput = z.infer<typeof listingPriceSchema>;

// ------------------------------------------------------------
// Venta
// ------------------------------------------------------------
export const saleExpenseItemSchema = z.object({
  category_id: uuidSchema,
  description: z.string().trim().max(300).default(""),
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
});

export const saleSchema = z.object({
  product_id: uuidSchema,
  sale_date: isoDateSchema,
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  customer_id: uuidSchema.nullable().optional(),
  payment_method: optionalTrimmed,
  amount_received: amountSchema.default(0),
  cash_account_id: uuidSchema.nullable().optional(),
  due_date: isoDateSchema.nullable().optional(),
  notes: optionalTrimmed,
  expenses: z.array(saleExpenseItemSchema).max(20).default([]),
  allow_date_before_purchase: z.coerce.boolean().default(false),
});

export type SaleInput = z.infer<typeof saleSchema>;

// ------------------------------------------------------------
// Venta de stock de accesorio
// ------------------------------------------------------------
export const accessorySaleSchema = z.object({
  product_id: uuidSchema,
  quantity: z.coerce.number().int().min(1, "La cantidad debe ser al menos 1."),
  sale_date: isoDateSchema,
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  customer_id: uuidSchema.nullable().optional(),
  payment_method: optionalTrimmed,
  amount_received: amountSchema.default(0),
  cash_account_id: uuidSchema.nullable().optional(),
  due_date: isoDateSchema.nullable().optional(),
  notes: optionalTrimmed,
});

export type AccessorySaleInput = z.infer<typeof accessorySaleSchema>;

// ------------------------------------------------------------
// Pedido (checkout público)
// ------------------------------------------------------------
export const orderDeliveryMethodSchema = z.enum(["envio", "retiro"]);

export const orderRequestSchema = z
  .object({
    product_id: uuidSchema,
    first_name: z.string().trim().min(1, "El nombre es obligatorio.").max(100),
    last_name: z.string().trim().min(1, "El apellido es obligatorio.").max(100),
    phone: z.string().trim().min(6, "Ingrese un teléfono válido.").max(30),
    instagram_username: z
      .string()
      .trim()
      .max(60)
      .transform((v) => v.replace(/^@/, ""))
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    delivery_method: orderDeliveryMethodSchema,
    shipping_address: optionalTrimmed,
    // Honeypot anti-spam: debe llegar vacío. No es un dato real del pedido.
    website: z.string().max(0, "").optional().default(""),
  })
  .refine((data) => data.delivery_method !== "envio" || Boolean(data.shipping_address), {
    message: "La dirección de envío es obligatoria.",
    path: ["shipping_address"],
  });

export type OrderRequestInput = z.infer<typeof orderRequestSchema>;

// ------------------------------------------------------------
// Consulta desde el sitio (nombre + WhatsApp)
// ------------------------------------------------------------
export const inquiryKindSchema = z.enum(["reloj", "contacto", "vender"]);
export const inquiryStatusSchema = z.enum(["nueva", "contactada", "cerrada"]);

export const inquirySchema = z.object({
  kind: inquiryKindSchema,
  product_id: uuidSchema.nullable().optional(),
  name: z.string().trim().min(1, "Escribí tu nombre.").max(100),
  phone: z
    .string()
    .trim()
    .max(30, "Revisá el número de WhatsApp.")
    .refine((v) => isPlausiblePhone(v), "Revisá el número de WhatsApp (ej.: 099 123 456)."),
  message: z
    .string()
    .trim()
    .max(2000)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  // Campo trampa anti-spam: debe llegar vacío.
  website: z.string().optional().default(""),
});

export type InquiryInput = z.infer<typeof inquirySchema>;

// ------------------------------------------------------------
// Promoción (Navidad, fechas especiales)
// ------------------------------------------------------------
export const promotionSchema = z
  .object({
    id: uuidSchema.nullable().optional(),
    name: z.string().trim().min(2, "Poné un nombre (ej.: Navidad).").max(40),
    headline: z
      .string()
      .trim()
      .max(120)
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    percent_off: z.coerce.number().int("Usá un número entero.").min(1, "Mínimo 1%.").max(70, "Máximo 70%."),
    starts_at: z.string().datetime({ offset: true, message: "Fecha de inicio inválida." }),
    ends_at: z.string().datetime({ offset: true, message: "Fecha de fin inválida." }),
    applies_to_all_watches: z.boolean(),
    product_ids: z.array(uuidSchema).max(500).default([]),
    is_active: z.boolean().default(true),
  })
  .refine((d) => Date.parse(d.ends_at) > Date.parse(d.starts_at), {
    message: "La fecha de fin tiene que ser después del inicio.",
    path: ["ends_at"],
  })
  .refine((d) => d.applies_to_all_watches || d.product_ids.length > 0, {
    message: "Elegí al menos un reloj (o marcá “todos los relojes”).",
    path: ["product_ids"],
  });

export type PromotionInput = z.infer<typeof promotionSchema>;

// ------------------------------------------------------------
// Gasto general
// ------------------------------------------------------------
export const generalExpenseSchema = z.object({
  expense_date: isoDateSchema,
  category_id: uuidSchema,
  description: z.string().trim().min(2, "La descripción es obligatoria.").max(300),
  amount: amountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  supplier_id: uuidSchema.nullable().optional(),
  payment_method: optionalTrimmed,
  due_date: isoDateSchema.nullable().optional(),
  is_recurring: z.coerce.boolean().default(false),
  notes: optionalTrimmed,
});

export type GeneralExpenseInput = z.infer<typeof generalExpenseSchema>;

// ------------------------------------------------------------
// Pago
// ------------------------------------------------------------
export const paymentTransactionTypeSchema = z.enum([
  "venta",
  "compra",
  "costo_producto",
  "gasto_general",
  "gasto_venta",
]);

export const paymentSchema = z.object({
  transaction_type: paymentTransactionTypeSchema,
  transaction_id: uuidSchema,
  payment_date: isoDateSchema,
  amount: positiveAmountSchema,
  currency: currencySchema,
  exchange_rate: rateSchema,
  payment_method: optionalTrimmed,
  cash_account_id: uuidSchema.nullable().optional(),
  notes: optionalTrimmed,
});

export type PaymentInput = z.infer<typeof paymentSchema>;

// ------------------------------------------------------------
// Cotización
// ------------------------------------------------------------
export const exchangeRateSchema = z.object({
  rate: rateSchema,
  buy_rate: rateSchema.nullable().optional(),
  sell_rate: rateSchema.nullable().optional(),
  rate_date: isoDateSchema,
  source: z.string().trim().min(1).max(100).default("manual"),
});

export type ExchangeRateInput = z.infer<typeof exchangeRateSchema>;

// ------------------------------------------------------------
// Caja
// ------------------------------------------------------------
export const cashAccountSchema = z.object({
  name: z.string().trim().min(2).max(100),
  currency: currencySchema,
  account_type: z.enum(["efectivo", "banco", "otro"]),
  initial_balance: amountSchema.default(0),
});

export const cashMovementSchema = z.object({
  account_id: uuidSchema,
  transaction_date: isoDateSchema,
  type: z.enum([
    "otro_ingreso",
    "aporte_dueno",
    "retiro_dueno",
    "otro_egreso",
    "ajuste_positivo",
    "ajuste_negativo",
  ]),
  amount: positiveAmountSchema,
  exchange_rate: rateSchema,
  description: z.string().trim().min(2, "La descripción es obligatoria.").max(300),
});

export const cashTransferSchema = z.object({
  from_account: uuidSchema,
  to_account: uuidSchema,
  transaction_date: isoDateSchema,
  amount_from: positiveAmountSchema,
  amount_to: positiveAmountSchema,
  exchange_rate: rateSchema,
  description: z.string().trim().max(300).default(""),
});

// ------------------------------------------------------------
// Clientes y proveedores
// ------------------------------------------------------------
export const customerSchema = z.object({
  full_name: z.string().trim().min(2, "El nombre es obligatorio.").max(200),
  phone: optionalTrimmed,
  email: z
    .string()
    .trim()
    .email("Email inválido.")
    .max(200)
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  document_id: optionalTrimmed,
  notes: optionalTrimmed,
});

export const supplierSchema = z.object({
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(200),
  contact_name: optionalTrimmed,
  phone: optionalTrimmed,
  email: z
    .string()
    .trim()
    .email("Email inválido.")
    .max(200)
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  notes: optionalTrimmed,
});

// ------------------------------------------------------------
// Configuración
// ------------------------------------------------------------
export const settingsSchema = z.object({
  business_name: z.string().trim().min(1).max(200),
  contact_email: z.string().trim().email().max(200).or(z.literal("")),
  whatsapp_number: z
    .string()
    .trim()
    .regex(/^\d{8,15}$/, "Número de WhatsApp en formato internacional sin + (ej: 59899123456)")
    .or(z.literal("")),
  instagram_url: z.string().trim().url().max(300).or(z.literal("")),
  address: z.string().trim().max(300),
  catalogue_intro: z.string().trim().max(2000),
  footer_text: z.string().trim().max(1000),
  privacy_text: z.string().trim().max(20000),
  terms_text: z.string().trim().max(20000),
  seo_title: z.string().trim().max(200),
  seo_description: z.string().trim().max(500),
  site_url: z.string().trim().url().max(300).or(z.literal("")),
  show_reserved_products: z.coerce.boolean(),
  show_uyu_conversion: z.coerce.boolean(),
  exchange_rate_warning_days: z.coerce.number().int().min(1).max(365),
  catalogue_rate_mode: z.enum(["latest", "fixed"]),
  catalogue_rate_value: rateSchema.nullable().optional(),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

// ------------------------------------------------------------
// Login
// ------------------------------------------------------------
export const loginSchema = z.object({
  email: z.string().trim().email("Ingrese un email válido.").max(200),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(200),
  next: z
    .string()
    .regex(/^\/(?!\/)[\w\-/?=&%.]*$/, "Redirección inválida.")
    .optional(),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email("Ingrese un email válido.").max(200),
});

export const passwordUpdateSchema = z.object({
  password: z
    .string()
    .min(10, "La contraseña debe tener al menos 10 caracteres.")
    .max(200)
    .regex(/[A-Za-z]/, "Debe incluir letras.")
    .regex(/\d/, "Debe incluir números."),
});
