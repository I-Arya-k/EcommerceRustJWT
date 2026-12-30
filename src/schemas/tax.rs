use serde::Deserialize;

#[derive(Debug, Deserialize)]
pub struct UpdateTaxSettingsRequest {
    pub tax_enabled: Option<bool>,
    pub default_tax_rate_id: Option<String>,
    pub default_tax_rate: Option<f64>,
    pub price_includes_tax: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct CreateTaxRateRequest {
    pub name: String,
    pub rate: f64,
    pub is_default: Option<bool>,
    pub is_active: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateTaxRateRequest {
    pub name: Option<String>,
    pub rate: Option<f64>,
    pub is_default: Option<bool>,
    pub is_active: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct ApplyGlobalTaxRequest {
    pub tax_enabled: bool,
    pub tax_rate_id: Option<String>,
    pub tax_type: Option<String>,
    pub tax_percentage: Option<f64>,
    pub price_includes_tax: Option<bool>,
}
