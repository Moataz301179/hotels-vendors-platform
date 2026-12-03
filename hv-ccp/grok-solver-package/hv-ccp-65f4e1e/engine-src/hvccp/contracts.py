"""Explicit version selection. Never modify the inherited v2 contract in place."""
import copy
import json
from pathlib import Path

PROFILES_DIR = Path(__file__).resolve().parent.parent / 'profiles'

def load_profile(profile_id):
    if profile_id not in ('hv_plan_v2', 'hv_plan_v3'):
        raise ValueError('CONTRACT_VERSION_UNSUPPORTED')
    profile = json.loads((PROFILES_DIR / (profile_id + '.json')).read_text())
    if 'extends' in profile:
        base = copy.deepcopy(load_profile(profile['extends']))
        base.update(profile)
        return base
    return profile
