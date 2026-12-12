from pydantic import BaseModel, Field, model_validator
from datetime import date


class AsteroidModel(BaseModel):

    asteroid_id: str = Field(min_length=1)
    name: str = Field(min_length=1)

    absolute_magnitude_h: float | None = Field(
        default=None, allow_inf_nan=False
    )

    diameter_min_km: float = Field(
        gt=0, allow_inf_nan=False
    )

    diameter_max_km: float = Field(
        gt=0, allow_inf_nan=False
    )

    velocity_kmh: float = Field(
        ge=0, allow_inf_nan=False
    )

    miss_distance_km: float = Field(
        ge=0, allow_inf_nan=False
    )

    miss_distance_lunar: float | None = Field(
        default=None, ge=0, allow_inf_nan=False
    )

    miss_distance_au: float | None = Field(
        default=None, ge=0, allow_inf_nan=False
    )

    approach_date: date

    approach_date_full: str | None = None

    approach_epoch_ms: int | None = Field(
        default=None
    )

    orbiting_body: str | None = Field(
        default=None, min_length=1
    )

    is_hazardous: bool = Field(strict=True)

    is_sentry_object: bool | None = Field(
        default=None, strict=True
    )

    @model_validator(mode="after")
    def validate_diameter(self):

        if self.diameter_max_km < self.diameter_min_km:
            raise ValueError(
                "Maximum diameter cannot be smaller than minimum diameter"
            )

        return self