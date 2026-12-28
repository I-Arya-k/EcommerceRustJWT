use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, FromRow)]
pub struct OrderRow {
    pub id: String,
    pub user_id: String,
    pub status: String,
    pub total_amount_str: String,
    pub shipping_address: String,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Order {
    pub id: String,
    pub user_id: String,
    pub status: String,
    pub total_amount: f64,
    pub shipping_address: String,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl OrderRow {
    pub fn into_order(self) -> Order {
        let total_amount = self.total_amount_str.parse::<f64>().unwrap_or(0.0);
        Order {
            id: self.id,
            user_id: self.user_id,
            status: self.status,
            total_amount,
            shipping_address: self.shipping_address,
            notes: self.notes,
            created_at: self.created_at,
            updated_at: self.updated_at,
        }
    }
}

#[derive(Debug, FromRow)]
pub struct OrderItemRow {
    pub id: String,
    pub order_id: String,
    pub product_id: Option<String>,
    pub product_name: String,
    pub unit_price_str: String,
    pub quantity: i32,
    pub line_total_str: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct OrderItem {
    pub id: String,
    pub order_id: String,
    pub product_id: Option<String>,
    pub product_name: String,
    pub unit_price: f64,
    pub quantity: i32,
    pub line_total: f64,
    pub created_at: DateTime<Utc>,
}

impl OrderItemRow {
    pub fn into_order_item(self) -> OrderItem {
        OrderItem {
            id: self.id,
            order_id: self.order_id,
            product_id: self.product_id,
            product_name: self.product_name,
            unit_price: self.unit_price_str.parse::<f64>().unwrap_or(0.0),
            quantity: self.quantity,
            line_total: self.line_total_str.parse::<f64>().unwrap_or(0.0),
            created_at: self.created_at,
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct OrderStatusHistory {
    pub id: String,
    pub order_id: String,
    pub old_status: Option<String>,
    pub new_status: String,
    pub changed_by: Option<String>,
    pub note: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct OrderDetail {
    #[serde(flatten)]
    pub order: Order,
    pub items: Vec<OrderItem>,
    pub history: Vec<OrderStatusHistory>,
}
