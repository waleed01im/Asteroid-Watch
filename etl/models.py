from datetime import date

from pydantic import BaseModel, Field, model_validator


class AsteroidModel(BaseModel):
    asteroid_id: str = Field(min_length=1)
    name: str = Field(min_length=1)

    diameter_min_km: float = Field(gt=0, allow_inf_nan=False)
    diameter_max_km: float = Field(gt=0, allow_inf_nan=False)
    velocity_kmh: float = Field(ge=0, allow_inf_nan=False)
    miss_distance_km: float = Field(ge=0, allow_inf_nan=False)

    approach_date: date
    approach_epoch_ms: int | None = None
    is_hazardous: bool = Field(strict=True)

    @model_validator(mode="after")
    def validate_diameter(self):
        if self.diameter_max_km < self.diameter_min_km:
            raise ValueError(
                "Maximum diameter cannot be smaller than minimum diameter"
            )
        return self
