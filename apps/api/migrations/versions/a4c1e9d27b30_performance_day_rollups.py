"""performance day rollups

Revision ID: a4c1e9d27b30
Revises: 22d607214ecb
Create Date: 2026-12-06 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a4c1e9d27b30'
down_revision: Union[str, Sequence[str], None] = '22d607214ecb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('performance_day_rollups',
    sa.Column('day', sa.Integer(), nullable=False),
    sa.Column('down_after_min', sa.Float(), nullable=False),
    sa.Column('windows_key', sa.String(length=40), nullable=False),
    sa.Column('rows', sa.JSON(), nullable=False),
    sa.Column('computed_at', sa.DateTime(timezone=True), nullable=False),
    sa.PrimaryKeyConstraint('day', 'down_after_min', name=op.f('pk_performance_day_rollups'))
    )


def downgrade() -> None:
    op.drop_table('performance_day_rollups')
