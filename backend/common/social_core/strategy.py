from social_django.strategy import DjangoStrategy


class DRFStrategy(DjangoStrategy):
    def __init__(self, storage, request=None, tpl=None):
        super().__init__(storage, request, tpl)
        self.session = {}

    def get_request_data(self, merge=True):
        if not self.request:
            return {}
        return self.request.data
