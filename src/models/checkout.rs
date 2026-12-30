use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct Region {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct City {
    pub id: String,
    pub region_id: String,
    pub name: String,
}

#[derive(Debug, FromRow)]
pub struct AreaRow {
    pub id: String,
    pub city_id: String,
    pub name: String,
    pub delivery_fee_str: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Area {
    pub id: String,
    pub city_id: String,
    pub name: String,
    pub delivery_fee: f64,
}

impl AreaRow {
    pub fn into_area(self) -> Area {
        Area {
            id: self.id,
            city_id: self.city_id,
            name: self.name,
            delivery_fee: self.delivery_fee_str.parse::<f64>().unwrap_or(100.0),
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct DeliveryAddress {
    pub id: String,
    pub user_id: String,
    pub full_name: String,
    pub phone_number: String,
    pub region_id: String,
    pub region_name: String,
    pub city_id: String,
    pub city_name: String,
    pub area_id: String,
    pub area_name: String,
    pub building_house_floor_street: String,
    pub colony_suburb_locality_landmark: Option<String>,
    pub address_line: String,
    pub label: String,
    pub is_default: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct InvoiceContact {
    pub user_id: String,
    pub full_name: Option<String>,
    pub email: Option<String>,
    pub phone_number: Option<String>,
    pub pan_number: Option<String>,
    pub updated_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize)]
pub struct CheckoutSummary {
    pub items_total: f64,
    pub tax_amount: f64,
    pub delivery_fee: f64,
    pub promo_code: Option<String>,
    pub discount_amount: f64,
    pub grand_total: f64,
}
