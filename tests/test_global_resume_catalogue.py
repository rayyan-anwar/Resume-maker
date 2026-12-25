import json
import re
from pathlib import Path


def test_global_resume_market_catalogue_covers_195_country_markets():
    source = (Path(__file__).resolve().parents[1] / "app.js").read_text(encoding="utf-8")
    base_match = re.search(r"const countries=(\[.*?\]);\s*const allCountryNames", source, re.S)
    extra_match = re.search(r"const allCountryNames=(\[.*?\]);\s*const familyGroups", source, re.S)
    assert base_match, "Base country profile registry is missing"
    assert extra_match, "Global country list is missing"

    base_profiles = json.loads(base_match.group(1))
    additional_names = json.loads(extra_match.group(1))
    markets = {profile["country"] for profile in base_profiles} | set(additional_names)

    assert len(markets) == 195
    assert {"India", "United States", "Pakistan", "Palestine", "Vatican City"} <= markets
    assert "region.append(option)" in source
    assert "apply.dataset.paper=c.paper" in source


def test_unverified_country_guidance_uses_employer_instructions():
    source = (Path(__file__).resolve().parents[1] / "app.js").read_text(encoding="utf-8")
    assert "There is no single mandatory national CV format." in source
    assert "a photo is not universally required" in source
