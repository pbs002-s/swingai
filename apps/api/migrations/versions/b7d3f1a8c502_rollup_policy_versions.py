"""rollup policy versions

Revision ID: b7d3f1a8c502
Revises: a4c1e9d27b30
Create Date: 2026-12-06 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b7d3f1a8c502'
down_revision: Union[str, Sequence[str], None] = 'a4c1e9d27b30'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('performance_day_rollups', sa.Column('thresholds_version_id', sa.Integer(), nullable=True))
    op.add_column('performance_day_rollups', sa.Column('shift_version_id', sa.Integer(), nullable=True))
    op.create_foreign_key(op.f('fk_performance_day_rollups_thresholds_version_id_policy_versions'), 'performance_day_rollups', 'policy_versions', ['thresholds_version_id'], ['id'])
    op.create_foreign_key(op.f('fk_performance_day_rollups_shift_version_id_policy_versions'), 'performance_day_rollups', 'policy_versions', ['shift_version_id'], ['id'])


def downgrade() -> None:
    op.drop_constraint(op.f('fk_performance_day_rollups_shift_version_id_policy_versions'), 'performance_day_rollups', type_='foreignkey')
    op.drop_constraint(op.f('fk_performance_day_rollups_thresholds_version_id_policy_versions'), 'performance_day_rollups', type_='foreignkey')
    op.drop_column('performance_day_rollups', 'shift_version_id')
    op.drop_column('performance_day_rollups', 'thresholds_version_id')
