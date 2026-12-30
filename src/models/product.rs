use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, FromRow)]
pub struct ProductRow {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub price_str: String,
    pub stock: i32,
    pub category: String,
    pub image_url: Option<String>,
    pub sku: Option<String>,
    pub is_active: bool,
    pub tax_enabled: bool,
    pub tax_rate_id: Option<String>,
    pub tax_type: Option<String>,
    pub tax_percentage_str: Option<String>,
    pub price_includes_tax: Option<bool>,
    pub created_by: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Product {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub price: f64,
    pub stock: i32,
    pub category: String,
    pub image_url: Option<String>,
    pub sku: Option<String>,
    pub is_active: bool,
    pub tax_enabled: bool,
    pub tax_rate_id: Option<String>,
    pub tax_type: Option<String>,
    pub tax_percentage: Option<f64>,
    pub price_includes_tax: Option<bool>,
    pub created_by: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl ProductRow {
    pub fn into_product(self) -> Product {
        let price = self.price_str.parse::<f64>().unwrap_or(0.0);
        let tax_percentage = self
            .tax_percentage_str
            .as_deref()
            .and_then(|s| s.parse::<f64>().ok());
        Product {
            id: self.id,
            name: self.name,
            description: self.description,
            price,
            stock: self.stock,
            category: self.category,
            image_url: self.image_url,
            sku: self.sku,
            is_active: self.is_active,
            tax_enabled: self.tax_enabled,
            tax_rate_id: self.tax_rate_id,
            tax_type: self.tax_type,
            tax_percentage,
            price_includes_tax: self.price_includes_tax,
            created_by: self.created_by,
            created_at: self.created_at,
            updated_at: self.updated_at,
        }
    }
}
