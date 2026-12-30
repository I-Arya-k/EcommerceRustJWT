use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde_json::{json, Value};

use crate::{
    error::{AppError, AppJson},
    middleware::admin::AdminUser,
    schemas::tax::{
        ApplyGlobalTaxRequest, CreateTaxRateRequest, UpdateTaxRateRequest, UpdateTaxSettingsRequest,
    },
    services::tax,
    state::AppState,
};

/// GET /tax/settings — Public read-only tax settings.
pub async fn get_public_settings(State(state): State<AppState>) -> Result<Json<Value>, AppError> {
    let settings = tax::get_tax_settings(&state.pool).await?;
    Ok(Json(json!({
        "success": true,
        "data": settings,
    })))
}

/// GET /admin/tax/settings
pub async fn get_settings(
    State(state): State<AppState>,
    _admin: AdminUser,
) -> Result<Json<Value>, AppError> {
    let settings = tax::get_tax_settings(&state.pool).await?;
    Ok(Json(json!({
        "success": true,
        "data": settings,
    })))
}

/// PUT/PATCH /admin/tax/settings
pub async fn update_settings(
    State(state): State<AppState>,
    _admin: AdminUser,
    AppJson(request): AppJson<UpdateTaxSettingsRequest>,
) -> Result<Json<Value>, AppError> {
    let settings = tax::update_tax_settings(&state.pool, request).await?;
    Ok(Json(json!({
        "success": true,
        "message": "Tax settings updated successfully",
        "data": settings,
    })))
}

/// POST /admin/tax/apply-global
pub async fn apply_global(
    State(state): State<AppState>,
    _admin: AdminUser,
    AppJson(request): AppJson<ApplyGlobalTaxRequest>,
) -> Result<Json<Value>, AppError> {
    let updated_count = tax::apply_global_tax(&state.pool, request).await?;
    Ok(Json(json!({
        "success": true,
        "message": "Global tax settings applied to all products",
        "updated_products": updated_count,
    })))
}

/// GET /admin/tax/rates
pub async fn list_rates(
    State(state): State<AppState>,
    _admin: AdminUser,
) -> Result<Json<Value>, AppError> {
    let rates = tax::list_tax_rates(&state.pool).await?;
    Ok(Json(json!({
        "success": true,
        "data": rates,
    })))
}

/// POST /admin/tax/rates
pub async fn create_rate(
    State(state): State<AppState>,
    _admin: AdminUser,
    AppJson(request): AppJson<CreateTaxRateRequest>,
) -> Result<(StatusCode, Json<Value>), AppError> {
    let rate = tax::create_tax_rate(&state.pool, request).await?;
    Ok((
        StatusCode::CREATED,
        Json(json!({
            "success": true,
            "message": "Tax rate created successfully",
            "data": rate,
        })),
    ))
}

/// PUT/PATCH /admin/tax/rates/{id}
pub async fn update_rate(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<String>,
    AppJson(request): AppJson<UpdateTaxRateRequest>,
) -> Result<Json<Value>, AppError> {
    let rate = tax::update_tax_rate(&state.pool, &id, request).await?;
    Ok(Json(json!({
        "success": true,
        "message": "Tax rate updated successfully",
        "data": rate,
    })))
}

/// DELETE /admin/tax/rates/{id}
pub async fn delete_rate(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    tax::delete_tax_rate(&state.pool, &id).await?;
    Ok(Json(json!({
        "success": true,
        "message": "Tax rate deleted successfully",
    })))
}
