"""Preloaded verified disaster safety guidance (English & Telugu) + Bilingual AI Safety Assistant."""

from typing import Dict, List, Literal, Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field
from app.agents.base import call_gemini_json
from app.core.supabase_client import get_supabase_admin

router = APIRouter(prefix="/ai", tags=["AI Safety Assistant"])

PRELOADED_GUIDANCE: Dict[str, Dict[str, List[str]]] = {
    "Flood": {
        "en": [
            "Move to higher ground immediately when safely accessible.",
            "Never walk, swim, or drive through floodwater.",
            "Stay away from fallen electrical wires and flooded electrical equipment.",
            "Follow official evacuation instructions.",
            "If trapped, seek a safe higher level without entering floodwater.",
        ],
        "te": [
            "సురక్షితంగా చేరుకోగలిగితే వెంటనే ఎత్తైన ప్రదేశానికి వెళ్లండి.",
            "వరద నీటిలో నడవవద్దు, ఈదవద్దు లేదా వాహనాలు నడపవద్దు.",
            "పడిపోయిన విద్యుత్ తీగలు మరియు నీట మునిగిన విద్యుత్ పరికరాలకు దూరంగా ఉండండి.",
            "అధికారిక తరలింపు సూచనలను పాటించండి.",
            "చిక్కుకుపోతే, వరద నీటిలోకి వెళ్లకుండా సురక్షితమైన పై అంతస్తుకు చేరుకోండి.",
        ],
    },
    "Earthquake": {
        "en": [
            "Drop, Cover, and Hold On during shaking.",
            "Protect your head and neck with your arms or under sturdy furniture.",
            "Stay away from windows, glass, and heavy objects.",
            "Avoid elevators.",
            "Check for gas leaks and structural hazards after shaking stops; expect aftershocks.",
        ],
        "te": [
            "భూకంపం వచ్చినప్పుడు వెంటనే కిందకు వంగి (Drop), తలను కప్పుకుని (Cover), గట్టిగా పట్టుకోండి (Hold On).",
            "మీ తల మరియు మెడను చేతులతో లేదా బలమైన బల్ల కింద రక్షించుకోండి.",
            "కిటికీలు, అద్దాలు మరియు బరువైన వస్తువులకు దూరంగా ఉండండి.",
            "లిఫ్టులను (elevators) ఉపయోగించవద్దు.",
            "కంపనం ఆగిన తర్వాత ప్రమాదాలను తనిఖీ చేయండి; తదుపరి ప్రకంపనలకు (aftershocks) సిద్ధంగా ఉండండి.",
        ],
    },
    "Cyclone": {
        "en": [
            "Follow official weather warnings and evacuate when instructed.",
            "Stay indoors away from windows and glass doors.",
            "Secure loose outdoor objects only when it is safe to do so.",
            "Keep drinking water, medicines, and charged power banks ready.",
        ],
        "te": [
            "అధికారిక వాతావరణ హెచ్చరికలను పాటించండి మరియు ఆదేశించినప్పుడు సురక్షిత ప్రాంతాలకు వెళ్లండి.",
            "కిటికీలు మరియు గాజు తలుపులకు దూరంగా ఇంట్లోనే ఉండండి.",
            "సురక్షితంగా ఉన్నప్పుడు మాత్రమే బయట ఉన్న వదులైన వస్తువులను భద్రపరచండి.",
            "తాగునీరు, మందులు మరియు ఛార్జ్ చేసిన పవర్ బ్యాంకులను సిద్ధంగా ఉంచుకోండి.",
        ],
    },
    "Landslide": {
        "en": [
            "Move away immediately from the path of moving soil and debris.",
            "Avoid valleys, steep slopes, and drainage channels in danger areas.",
            "Watch for unusual ground movement, cracks, or rumbling sounds.",
            "Follow official evacuation instructions.",
        ],
        "te": [
            "కదులుతున్న మట్టి మరియు శిథిలాల మార్గం నుండి వెంటనే దూరంగా వెళ్లండి.",
            "ప్రమాదకర ప్రాంతాల్లో లోయలు మరియు నీటి ప్రవాహ మార్గాలకు దూరంగా ఉండండి.",
            "అసాధారణ భూమి కదలికలు లేదా శబ్దాలను గమనించండి.",
            "అధికారిక తరలింపు సూచనలను పాటించండి.",
        ],
    },
    "Fire": {
        "en": [
            "Move away from smoke and flames immediately using safe exits.",
            "Stay low under smoke if visibility is poor.",
            "Avoid elevators.",
            "Contact emergency services (112 in India) once safe.",
            "Do not re-enter a burning building.",
        ],
        "te": [
            "సురక్షితమైన నిష్క్రమణ మార్గాల ద్వారా పొగ మరియు మంటల నుండి వెంటనే దూరంగా వెళ్లండి.",
            "పొగ ఎక్కువగా ఉంటే నేలకు దగ్గరగా వంగి కదలండి.",
            "లిఫ్టులను ఉపయోగించవద్దు.",
            "సురక్షితంగా బయటకు వచ్చాక అత్యవసర సేవలకు (భారతదేశంలో 112) కాల్ చేయండి.",
            "మండుతున్న భవనంలోకి తిరిగి ప్రవేశించవద్దు.",
        ],
    },
}


class SafetyAssistantRequest(BaseModel):
    emergency_type: str = Field(default="Flood", max_length=60)
    message: str = Field(..., min_length=2, max_length=1200)
    language: Literal["en", "te"] = "en"
    region: Optional[str] = None


@router.post("/safety-assistant")
async def safety_assistant(payload: SafetyAssistantRequest):
    """
    Bilingual (English/Telugu) Emergency Safety Assistant.
    Always returns verified preloaded protective actions immediately, and enriches
    with Gemini AI guidance when GEMINI_API_KEY is configured.
    """
    lang = payload.language
    matched_type = next(
        (k for k in PRELOADED_GUIDANCE if k.lower() in payload.emergency_type.lower()),
        "Flood",
    )
    immediate_actions = PRELOADED_GUIDANCE[matched_type][lang]
    emergency_contact = (
        "112 (India National Emergency Number)"
        if lang == "en"
        else "112 (భారత జాతీయ అత్యవసర నంబర్)"
    )

    system_prompt = (
        f"You are a calm, accurate Emergency Safety Assistant responding in "
        f"{'Telugu (తెలుగు)' if lang == 'te' else 'English'}. "
        "Provide concise protective actions first, ask at most 2 essential follow-up questions, "
        "distinguish general safety advice from live alerts, and NEVER pretend to contact or dispatch rescue teams. "
        "Remind the user of 112 for India emergencies and offer to help submit an SOS report. "
        "Return JSON with keys: advice (string), next_steps (list of strings), follow_up_questions (list of strings)."
    )
    user_prompt = (
        f"Emergency Type: {payload.emergency_type}\n"
        f"Region: {payload.region or 'Not specified'}\n"
        f"User Situation: {payload.message}"
    )

    ai_result = await call_gemini_json(system_prompt, user_prompt, timeout_seconds=15.0, max_retries=1)

    response_payload = {
        "emergency_type": matched_type,
        "language": lang,
        "immediate_actions": immediate_actions,
        "emergency_contact": emergency_contact,
        "ai_available": bool(ai_result.get("success")),
        "ai_guidance": ai_result.get("data") if ai_result.get("success") else None,
        "ai_note": (
            None
            if ai_result.get("success")
            else "Preloaded verified safety instructions shown immediately. Live AI elaboration awaits GEMINI_API_KEY."
        ),
        "disclaimer": (
            "General safety guidance only. This assistant does not dispatch emergency services; call 112 or submit an SOS."
            if lang == "en"
            else "ఇది సాధారణ భద్రతా సూచన మాత్రమే. ఈ సహాయకుడు రెస్క్యూ బృందాలను పంపడు; అత్యవసరమైతే 112కు కాల్ చేయండి లేదా SOS పంపండి."
        ),
    }

    sb = get_supabase_admin()
    if sb is not None:
        try:
            sb.table("ai_conversations").insert(
                {
                    "language": lang,
                    "emergency_type": matched_type,
                    "user_message": payload.message,
                    "assistant_response": response_payload,
                }
            ).execute()
        except Exception:
            pass

    return response_payload
