"""Pydantic schemas for Emergency Management APIs."""

from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

EmergencyCategory = Literal[
    "Flood",
    "Earthquake",
    "Cyclone",
    "Fire",
    "Landslide",
    "Medical Emergency",
    "Food Shortage",
    "Water Shortage",
    "Other",
]

SeverityLevel = Literal["low", "medium", "high", "critical"]
EmergencyStatus = Literal["active", "monitoring", "contained", "resolved"]
RequestStatus = Literal[
    "Submitted",
    "Under Review",
    "Verified",
    "Assigned",
    "In Progress",
    "Resolved",
    "Rejected",
]
ResourceCategory = Literal[
    "Drinking Water",
    "Food Packages",
    "Medicines",
    "Medical Equipment",
    "Blankets",
    "Clothing",
    "Rescue Equipment",
    "Shelter Materials",
    "Other Essentials",
]
UserRole = Literal[
    "citizen",
    "emergency_responder",
    "supplier",
    "logistics_coordinator",
    "admin",
]


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    organization: Optional[str] = Field(default=None, max_length=150)
    region: Optional[str] = Field(default=None, max_length=100)


class RoleUpdate(BaseModel):
    role: UserRole


class EmergencyCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5, max_length=2000)
    category: EmergencyCategory
    severity: SeverityLevel = "medium"
    region: str = Field(..., min_length=2, max_length=120)
    address: Optional[str] = Field(default=None, max_length=300)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    affected_people: int = Field(default=0, ge=0)
    is_simulated: bool = False


class EmergencyUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    severity: Optional[SeverityLevel] = None
    status: Optional[EmergencyStatus] = None
    affected_people: Optional[int] = Field(default=None, ge=0)
    assigned_coordinator: Optional[str] = None


class EmergencyRequestCreate(BaseModel):
    category: EmergencyCategory
    affected_people: int = Field(default=1, ge=1, le=100000)
    description: str = Field(..., min_length=10, max_length=2000)
    requested_supplies: List[str] = Field(default_factory=list)
    location_consent: bool = False
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    address: Optional[str] = Field(default=None, max_length=300)
    region: Optional[str] = Field(default=None, max_length=120)
    photo_urls: List[str] = Field(default_factory=list)
    is_simulated: bool = False


class EmergencyRequestStatusUpdate(BaseModel):
    status: RequestStatus
    urgency: Optional[SeverityLevel] = None
    note: Optional[str] = Field(default=None, max_length=500)


class ResourceCreate(BaseModel):
    supplier_id: Optional[str] = None
    name: str = Field(..., min_length=2, max_length=150)
    category: ResourceCategory
    quantity: int = Field(..., ge=0)
    unit: str = Field(default="units", min_length=1, max_length=40)
    unit_price: float = Field(default=0.0, ge=0)
    reorder_threshold: int = Field(default=20, ge=0)
    location: str = Field(..., min_length=2, max_length=200)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    expiry_date: Optional[date] = None
    is_simulated: bool = False


class ResourceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    category: Optional[ResourceCategory] = None
    quantity: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, max_length=40)
    unit_price: Optional[float] = Field(default=None, ge=0)
    reorder_threshold: Optional[int] = Field(default=None, ge=0)
    location: Optional[str] = Field(default=None, max_length=200)
    expiry_date: Optional[date] = None


class ResourceReserveRequest(BaseModel):
    quantity: int = Field(..., gt=0)
    reference_id: Optional[str] = None
    notes: str = Field(default="Emergency allocation reservation", max_length=300)


class SupplierCreate(BaseModel):
    business_name: str = Field(..., min_length=2, max_length=180)
    contact_name: str = Field(..., min_length=2, max_length=120)
    contact_email: str = Field(..., min_length=5, max_length=150)
    contact_phone: str = Field(..., min_length=5, max_length=40)
    region: str = Field(..., min_length=2, max_length=120)
    address: str = Field(..., min_length=4, max_length=300)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    categories: List[str] = Field(default_factory=list)
    is_available: bool = True
    is_simulated: bool = False


class SupplierUpdate(BaseModel):
    business_name: Optional[str] = Field(default=None, max_length=180)
    contact_name: Optional[str] = Field(default=None, max_length=120)
    contact_phone: Optional[str] = Field(default=None, max_length=40)
    region: Optional[str] = Field(default=None, max_length=120)
    address: Optional[str] = Field(default=None, max_length=300)
    categories: Optional[List[str]] = None
    is_available: Optional[bool] = None
    is_verified: Optional[bool] = None


class OrderItemInput(BaseModel):
    resource_id: Optional[str] = None
    item_name: str = Field(..., min_length=2, max_length=150)
    quantity: int = Field(..., gt=0)
    unit_price: float = Field(default=0.0, ge=0)


class OrderCreate(BaseModel):
    emergency_id: Optional[str] = None
    supplier_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    items: List[OrderItemInput] = Field(..., min_length=1)
    is_simulated: bool = False


class OrderSupplierAction(BaseModel):
    action: Literal["accepted", "rejected", "dispatched", "delivered"]
    notes: Optional[str] = Field(default=None, max_length=500)


class VehicleCreate(BaseModel):
    registration_number: str = Field(..., min_length=3, max_length=40)
    vehicle_type: Literal["truck", "van", "ambulance", "boat", "helicopter", "pickup"]
    capacity_kg: int = Field(..., gt=0)
    driver_name: str = Field(..., min_length=2, max_length=120)
    driver_phone: str = Field(..., min_length=5, max_length=40)
    current_location: Optional[str] = Field(default=None, max_length=200)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    is_simulated: bool = False


class DeliveryCreate(BaseModel):
    order_id: Optional[str] = None
    emergency_id: Optional[str] = None
    vehicle_id: Optional[str] = None
    origin_address: str = Field(..., min_length=3, max_length=300)
    destination_address: str = Field(..., min_length=3, max_length=300)
    origin_lat: Optional[float] = None
    origin_lng: Optional[float] = None
    dest_lat: Optional[float] = None
    dest_lng: Optional[float] = None
    estimated_arrival: Optional[datetime] = None
    is_simulated: bool = False


class DeliveryLocationUpdate(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    location_label: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["scheduled", "loading", "in_transit", "delayed", "delivered", "cancelled"]] = None
    delay_reason: Optional[str] = Field(default=None, max_length=300)


class RouteRequest(BaseModel):
    origin_lat: float = Field(..., ge=-90, le=90)
    origin_lng: float = Field(..., ge=-180, le=180)
    dest_lat: float = Field(..., ge=-90, le=90)
    dest_lng: float = Field(..., ge=-180, le=180)
    avoid_tolls: bool = False


class AIAssessRequest(BaseModel):
    emergency_id: Optional[str] = None
    request_id: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    affected_people: int = 1
    region: Optional[str] = None


class AIAllocateRequest(BaseModel):
    emergency_id: str
    required_categories: List[str] = Field(default_factory=list)


class AIRouteRequest(BaseModel):
    emergency_id: Optional[str] = None
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    known_hazards: List[str] = Field(default_factory=list)


class AIPlanRequest(BaseModel):
    emergency_id: str
    prompt_override: Optional[str] = None


class AIAssistantRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=1500)


class AIRecommendationReview(BaseModel):
    approval_status: Literal["approved", "rejected"]
