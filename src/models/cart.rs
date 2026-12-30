use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, FromRow)]
pub struct CartItemRow {
    pub id: String,
    pub product_id: String,
    pub product_name: String,
    pub unit_price_str: String,
    pub stock: i32,
    pub image_url: Option<String>,
    pub is_active: bool,
    pub quantity: i32,
    pub tax_enabled: bool,
    pub tax_type: Option<String>,
    pub tax_percentage_str: Option<String>,
    pub price_includes_tax: Option<bool>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct CartItem {
    pub id: String,
    pub product_id: String,
    pub product_name: String,
    pub unit_price: f64,
    pub stock: i32,
    pub image_url: Option<String>,
    pub is_active: bool,
    pub quantity: i32,
    pub subtotal: f64,
    pub tax_enabled: bool,
    pub tax_name: Option<String>,
    pub tax_rate: f64,
    pub price_includes_tax: bool,
    pub tax_amount: f64,
    pub line_total: f64,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct CartSummary {
    pub items: Vec<CartItem>,
    pub item_count: usize,
    pub total_quantity: i64,
    pub subtotal: f64,
    pub tax_amount: f64,
    pub total: f64,
}
