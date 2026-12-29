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

    assert len(markets - {"Hong Kong", "Taiwan"}) == 195
    assert len(markets) == 197
    assert {"Hong Kong", "Taiwan"} <= markets
    assert {"India", "United States", "Pakistan", "Palestine", "Vatican City", "Comoros", "Côte d'Ivoire"} <= markets
    assert "region.append(option)" in source
    assert "apply.dataset.paper=c.paper" in source


def test_unverified_country_guidance_uses_employer_instructions():
    source = (Path(__file__).resolve().parents[1] / "app.js").read_text(encoding="utf-8")
    assert "There is no single mandatory national CV format." in source
    assert "a photo is not universally required" in source

def test_chat_history_is_local_and_clearable():
    source = (Path(__file__).resolve().parents[1] / "app.js").read_text(encoding="utf-8")
    markup = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8")
    assert 'const HISTORY_KEY="forma-chat-history-v1"' in source
    assert "persistConversations()" in source
    assert 'id="clearChatHistory"' in markup
    assert "stored only in this browser on this device" in markup


def test_firebase_config_is_external_and_has_no_admin_secret():
    root = Path(__file__).resolve().parents[1]
    config = (root / "firebase-config.js").read_text(encoding="utf-8")
    markup = (root / "index.html").read_text(encoding="utf-8")
    assert "window.FORMA_FIREBASE_CONFIG" in config
    assert "firebase-config.js" in markup
    assert "YOUR_FIREBASE_WEB_API_KEY" in config
    assert "serviceAccount" not in config


def test_custom_media_provider_request_and_response_adapters_are_configurable():
    root = Path(__file__).resolve().parents[1]
    source = (root / "app.js").read_text(encoding="utf-8")
    markup = (root / "index.html").read_text(encoding="utf-8")
    assert 'id="modelRequestTemplate"' in markup
    assert 'id="modelResponsePath"' in markup
    assert 'body=apply(body)' in source
    assert 'const apply=value=>' in source
    assert "path.replace(" in source
