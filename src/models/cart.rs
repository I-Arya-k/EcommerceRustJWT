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
    pub total: f64,
}

impl CartItemRow {
    pub fn into_cart_item(self) -> CartItem {
        let unit_price = self.unit_price_str.parse::<f64>().unwrap_or(0.0);
        let line_total = ((unit_price * self.quantity as f64) * 100.0).round() / 100.0;
        CartItem {
            id: self.id,
            product_id: self.product_id,
            product_name: self.product_name,
            unit_price,
            stock: self.stock,
            image_url: self.image_url,
            is_active: self.is_active,
            quantity: self.quantity,
            line_total,
            created_at: self.created_at,
            updated_at: self.updated_at,
        }
    }
}
