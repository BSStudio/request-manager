import base64
import json
from datetime import UTC, datetime

import pytest
from model_bakery import baker

from tests.factories import make_user
from video_requests.models import Video
from video_requests.website import get_website_draft_url

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def website_url(settings):
    settings.WEBSITE_URL = "https://website.example.com"


@pytest.fixture
def video():
    # 00:30 on the 21st in Budapest.
    request = baker.make(
        "video_requests.Request",
        start_datetime=datetime(2026, 11, 20, 23, 30, tzinfo=UTC),
        end_datetime=datetime(2026, 11, 21, 2, tzinfo=UTC),
    )
    return baker.make(
        "video_requests.Video", request=request, title="Gólyabál – őszi összefoglaló"
    )


def add_crew_member(video, position, member):
    baker.make(
        "video_requests.CrewMember",
        request=video.request,
        member=member,
        position=position,
    )


def get_payload(video):
    page, data = get_website_draft_url(video).split("?data=")
    assert page == "https://website.example.com/admin/videos/new"
    assert "=" not in data
    return json.loads(base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)))


def test_holds_the_title_the_local_date_and_the_crew_by_position(video):
    karoly = make_user(username="kamera.karoly")
    video.editor = make_user(username="vago.vilma")
    add_crew_member(video, "Operatőr", karoly)
    add_crew_member(video, "Operatőr", make_user(username="gyarto.gabor"))
    add_crew_member(video, "Riporter", karoly)

    assert get_payload(video) == {
        "title": "Gólyabál – őszi összefoglaló",
        "recordedAt": "2026-11-21",
        "crew": {
            "Vágó": ["vago.vilma"],
            "Operatőr": ["gyarto.gabor", "kamera.karoly"],
            "Riporter": ["kamera.karoly"],
        },
    }


def test_lists_a_person_once_per_position(video):
    vilma = make_user(username="vago.vilma")
    video.editor = vilma
    add_crew_member(video, "Vágó", vilma)
    add_crew_member(video, "Operatőr", vilma)
    add_crew_member(video, "Operatőr", vilma)

    assert get_payload(video)["crew"] == {
        "Vágó": ["vago.vilma"],
        "Operatőr": ["vago.vilma"],
    }


def test_works_without_an_editor_and_crew(video):
    assert get_payload(video)["crew"] == {}


def test_is_missing_once_the_video_has_a_link(video):
    video.additional_data = {"publishing": {"website": "https://example.com/video"}}

    assert get_website_draft_url(video) is None


def test_the_crew_size_does_not_add_queries(video, django_assert_num_queries):
    for _ in range(3):
        add_crew_member(video, "Operatőr", make_user())
    video = Video.objects.get(pk=video.pk)

    with django_assert_num_queries(2):  # the request and its crew
        get_website_draft_url(video)
