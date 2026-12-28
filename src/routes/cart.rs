use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde_json::{json, Value};

use crate::{
    error::{AppError, AppJson},
    middleware::auth::AuthUser,
    schemas::cart::{AddToCartRequest, UpdateCartItemRequest},
    services::cart,
    state::AppState,
};

pub async fn get_cart(
    auth_user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Value>, AppError> {
    let summary = cart::get_cart(&state.pool, &auth_user.id).await?;

    Ok(Json(json!({
        "success": true,
        "data": summary,
    })))
}

pub async fn add_item(
    auth_user: AuthUser,
    State(state): State<AppState>,
    AppJson(payload): AppJson<AddToCartRequest>,
) -> Result<(StatusCode, Json<Value>), AppError> {
    let summary = cart::add_to_cart(&state.pool, &auth_user.id, payload).await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "success": true,
            "message": "Item added to cart",
            "data": summary,
        })),
    ))
}

pub async fn update_item(
    auth_user: AuthUser,
    State(state): State<AppState>,
    Path(product_id): Path<String>,
    AppJson(payload): AppJson<UpdateCartItemRequest>,
) -> Result<Json<Value>, AppError> {
    let summary = cart::update_cart_item(&state.pool, &auth_user.id, &product_id, payload).await?;

    Ok(Json(json!({
        "success": true,
        "message": "Cart item updated",
        "data": summary,
    })))
}

pub async fn remove_item(
    auth_user: AuthUser,
    State(state): State<AppState>,
    Path(product_id): Path<String>,
) -> Result<Json<Value>, AppError> {
    let summary = cart::remove_cart_item(&state.pool, &auth_user.id, &product_id).await?;

    Ok(Json(json!({
        "success": true,
        "message": "Item removed from cart",
        "data": summary,
    })))
}

pub async fn clear_cart(
    auth_user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Value>, AppError> {
    cart::clear_cart(&state.pool, &auth_user.id).await?;

    Ok(Json(json!({
        "success": true,
        "message": "Cart cleared",
    })))
}
