"""Request/response schemas for optional server-side math tool verification."""

from __future__ import annotations

import math
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_ABS_VALUE = 1e6


def _validate_finite_matrix(
    mat: list[list[float]],
    min_rows: int,
    max_rows: int,
    min_cols: int,
    max_cols: int,
    square: bool = False,
) -> list[list[float]]:
    if not (min_rows <= len(mat) <= max_rows):
        raise ValueError(f"Số hàng phải nằm trong [{min_rows}, {max_rows}].")
    n_cols = len(mat[0])
    if not (min_cols <= n_cols <= max_cols):
        raise ValueError(f"Số cột phải nằm trong [{min_cols}, {max_cols}].")
    if square and len(mat) != n_cols:
        raise ValueError("Ma trận phải là ma trận vuông.")
    cleaned: list[list[float]] = []
    for row in mat:
        if len(row) != n_cols:
            raise ValueError("Mọi hàng của ma trận phải có cùng số cột.")
        out_row: list[float] = []
        for val in row:
            fval = float(val)
            if not math.isfinite(fval) or abs(fval) > MAX_ABS_VALUE:
                raise ValueError(f"Mọi phần tử phải là số thực hữu hạn trong phạm vi ±{int(MAX_ABS_VALUE)}.")
            out_row.append(fval)
        cleaned.append(out_row)
    return cleaned


class Point2D(BaseModel):
    model_config = ConfigDict(extra="forbid")

    t: float
    y: float

    @field_validator("t", "y")
    @classmethod
    def check_finite(cls, v: float) -> float:
        fv = float(v)
        if not math.isfinite(fv) or abs(fv) > MAX_ABS_VALUE:
            raise ValueError("Tọa độ điểm phải là số thực hữu hạn trong ±10^6.")
        return fv


class ProjectionVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mode: Literal["matrix", "polynomial"] = "matrix"
    matrix_a: list[list[float]] | None = None
    vector_b: list[float] | None = None
    points: list[Point2D] | None = Field(default=None, min_length=2, max_length=20)
    degree: int = Field(default=1, ge=1, le=3)

    @model_validator(mode="after")
    def validate_mode(self) -> ProjectionVerifyRequest:
        if self.mode == "matrix":
            if self.matrix_a is None or self.vector_b is None:
                raise ValueError("Chế độ matrix cần đủ matrix_a và vector_b.")
            self.matrix_a = _validate_finite_matrix(self.matrix_a, 1, 10, 1, 8)
            if len(self.vector_b) != len(self.matrix_a):
                raise ValueError("Độ dài vector b phải bằng số hàng m của A.")
            cleaned_b: list[float] = []
            for v in self.vector_b:
                fv = float(v)
                if not math.isfinite(fv) or abs(fv) > MAX_ABS_VALUE:
                    raise ValueError("Vector b chứa giá trị không hữu hạn hoặc vượt ±10^6.")
                cleaned_b.append(fv)
            self.vector_b = cleaned_b
        else:
            if not self.points or len(self.points) < self.degree + 1:
                raise ValueError(f"Cần ít nhất {self.degree + 1} điểm cho đa thức bậc {self.degree}.")
        return self


class SvdVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    matrix_a: list[list[float]]

    @field_validator("matrix_a")
    @classmethod
    def validate_a(cls, v: list[list[float]]) -> list[list[float]]:
        return _validate_finite_matrix(v, 1, 8, 1, 8)


class SymmetricVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    matrix_a: list[list[float]]

    @field_validator("matrix_a")
    @classmethod
    def validate_a(cls, v: list[list[float]]) -> list[list[float]]:
        return _validate_finite_matrix(v, 1, 8, 1, 8, square=True)


class MathVerifyResponse(BaseModel):
    engine: str
    mode: str
    verified: bool
    result: dict[str, Any]
    invariants: dict[str, Any]
    compute_ms: float
    credits_awarded: bool = False  # Free math tools NEVER auto-award learning credit
