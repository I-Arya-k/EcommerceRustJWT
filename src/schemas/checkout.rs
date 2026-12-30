use serde::Deserialize;

#[derive(Debug, Deserialize)]
pub struct CityQuery {
    pub region_id: String,
}

#[derive(Debug, Deserialize)]
pub struct AreaQuery {
    pub city_id: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateAddressRequest {
    pub full_name: String,
    pub phone_number: String,
    pub region_id: String,
    pub city_id: String,
    pub area_id: String,
    pub building_house_floor_street: String,
    pub colony_suburb_locality_landmark: Option<String>,
    pub address_line: String,
    pub label: Option<String>,
    pub is_default: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateAddressRequest {
    pub full_name: Option<String>,
    pub phone_number: Option<String>,
    pub region_id: Option<String>,
    pub city_id: Option<String>,
    pub area_id: Option<String>,
    pub building_house_floor_street: Option<String>,
    pub colony_suburb_locality_landmark: Option<String>,
    pub address_line: Option<String>,
    pub label: Option<String>,
    pub is_default: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateInvoiceContactRequest {
    pub full_name: Option<String>,
    pub email: Option<String>,
    pub phone_number: Option<String>,
    pub pan_number: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ApplyPromoRequest {
    pub code: String,
    pub address_id: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CheckoutSummaryRequest {
    pub address_id: Option<String>,
    pub promo_code: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CheckoutOrderRequest {
    pub address_id: String,
    pub promo_code: Option<String>,
    pub payment_method: Option<String>,
    pub notes: Option<String>,
}
