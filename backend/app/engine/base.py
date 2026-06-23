# BMS 계산엔진 베이스 클래스
from abc import ABC, abstractmethod
from sqlalchemy.ext.asyncio import AsyncSession


class BaseEngine(ABC):
    """모든 계산엔진의 추상 베이스 클래스"""

    @abstractmethod
    async def calculate(self, db: AsyncSession, version_id: int, year: int) -> dict:
        """계산 실행 후 결과 딕셔너리 반환"""
        pass
