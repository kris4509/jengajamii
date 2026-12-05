import json
from typing import cast
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User


class AssistantInputSerializer(serializers.Serializer):
    task = serializers.ChoiceField(
        choices=('guidance', 'report_draft', 'campaign_draft'),
    )
    language = serializers.ChoiceField(
        choices=('en', 'sw'),
        default='en',
    )
    message = serializers.CharField(
        trim_whitespace=True,
        min_length=3,
        max_length=4000,
    )

    def to_internal_value(self, data):
        if not isinstance(data, dict):
            return super().to_internal_value(data)
        unexpected_fields = set(data) - {'task', 'language', 'message'}
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)


SYSTEM_PROMPTS = {
    'guidance': (
        'You are JengaJamii, an English/Kiswahili community platform assistant. '
        'Explain JengaJamii reporting, organisation verification, campaigns and contribution '
        'workflows accurately. Do not claim to create records or process money.'
    ),
    'report_draft': (
        'Help the user draft an Infrastructure Watch report. Organize useful facts clearly: '
        'title, location description, issue description, category and urgent-safety context. '
        'Do not invent addresses, coordinates, categories or status. Use the selected language. '
        'For immediate danger, direct the user to local emergency services rather than JengaJamii.'
    ),
    'campaign_draft': (
        'Help a verified organisation draft a Community Aid campaign. Produce a concise title, '
        'summary, description and clearly labelled monetary target or non-cash needs. '
        'Do not invent registration details, beneficiary identities or funding totals.'
    ),
}


def call_llm(system_prompt: str, message: str) -> str:
    api_url = getattr(settings, 'LLM_API_URL', '').strip()
    api_key = getattr(settings, 'LLM_API_KEY', '').strip()
    if not api_url or not api_key:
        raise AssistantUnavailable('The AI provider is not configured.')

    model = getattr(settings, 'LLM_MODEL', 'llama-3.1-8b-instant')
    payload = json.dumps({
        'model': model,
        'temperature': 0.3,
        'messages': [
            {'role': 'system', 'content': system_prompt},
            {'role': 'user', 'content': message},
        ],
    }).encode('utf-8')
    request = Request(
        api_url,
        data=payload,
        headers={
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'User-Agent': 'JengaJamii/1.0',
        },
        method='POST',
    )
    try:
        with urlopen(request, timeout=30) as response:
            body = json.loads(response.read().decode('utf-8'))
    except HTTPError as exc:
        raise AssistantProviderError(
            f'The AI provider returned HTTP {exc.code}.'
        ) from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise AssistantProviderError('The AI provider is unavailable.') from exc

    choices = body.get('choices')
    if not isinstance(choices, list) or not choices:
        raise AssistantProviderError('The AI provider returned no response.')
    message_data = choices[0].get('message') if isinstance(choices[0], dict) else None
    content = message_data.get('content') if isinstance(message_data, dict) else None
    if not isinstance(content, str) or not content.strip():
        raise AssistantProviderError('The AI provider returned an empty response.')
    return content.strip()


class AssistantUnavailable(Exception):
    pass


class AssistantProviderError(Exception):
    pass


class AssistantChatView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = AssistantInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        values = cast(dict[str, str], serializer.validated_data)
        task = values['task']
        language = values['language']

        if task == 'campaign_draft' and request.user.role != User.Role.ORGANISATION:
            return Response(
                {'detail': 'Campaign drafting is limited to organisation accounts.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        language_note = (
            'Respond in Kiswahili.'
            if language == 'sw'
            else 'Respond in clear English.'
        )
        prompt = (
            f'{SYSTEM_PROMPTS[task]} {language_note} '
            'Never claim to submit, publish, verify or pay for anything. '
            'Do not ask for passwords, payment credentials or unnecessary personal data.'
        )
        try:
            response_text = call_llm(prompt, values['message'])
        except AssistantUnavailable as exc:
            return Response(
                {'detail': str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except AssistantProviderError as exc:
            return Response(
                {'detail': str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception:
            return Response(
                {'detail': 'The AI provider is unavailable.'},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        return Response({
            'response': response_text,
            'task': task,
            'language': language,
        })
