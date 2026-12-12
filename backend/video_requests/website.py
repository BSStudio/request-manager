import base64
import json
from collections import defaultdict

from django.conf import settings
from django.utils.timezone import localdate

from video_requests.models import Video


def get_website_draft_url(video: Video) -> str | None:
    """The website's new video page, filled in from the video, until the video has a link."""
    if video.published_url:
        return None

    usernames_by_position = defaultdict(set)
    if video.editor:
        usernames_by_position["Vágó"].add(video.editor.username)
    for position, username in video.request.crew.order_by("position").values_list(
        "position", "member__username"
    ):
        usernames_by_position[position].add(username)

    payload = {
        "title": video.title,
        "recordedAt": localdate(video.request.start_datetime).isoformat(),
        "crew": {
            position: sorted(usernames)
            for position, usernames in usernames_by_position.items()
        },
    }
    # As short as possible: the website's login drops return URLs over 2048 characters.
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode()
    encoded = base64.urlsafe_b64encode(data).rstrip(b"=").decode()
    return f"{settings.WEBSITE_URL}/admin/videos/new?data={encoded}"
