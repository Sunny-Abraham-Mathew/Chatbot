import json

from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel

app = FastAPI(title="Pixel Arcade API")


class Advertisement(BaseModel):
    id: str
    title: str
    description: str
    image: str
    buttonText: str


class HiddenAdvertisement(Advertisement):
    promoCode: str


PROMO_CODE = "80 73 88 69 76 95 65 82 67 65 68 69 95 72 73 68 68 69 78"


ADVERTISEMENTS = [
    Advertisement(
        id="special-offer",
        title="Special Offer",
        description="Play both games for the price of one! Limited time only!",
        image="/neon-arcade-special-offer.png",
        buttonText="PLAY NOW",
    ),
    Advertisement(
        id="level-up",
        title="Level Up",
        description="Play both games and get 50% more fun!",
        image="/retro-pixel-arcade-level-up.png",
        buttonText="PLAY NOW",
    ),
    Advertisement(
        id="hidden-secret",
        title="Hidden Secret",
        description="Explore the hidden stuffs...",
        image="/neon-arcade-hidden-treasures.png",
        buttonText="DISCOVER",
    ),
]

HIDDEN_ADVERTISEMENT = HiddenAdvertisement(
    id="pixel-arcade-collection",
    title="THE PIXEL ARCADE COLLECTION",
    description=(
        "Discover something special in the PIXEL ARCADE collection! "
        "Explore our latest arcade experience and enjoy something you won't "
        "find anywhere else."
    ),
    image="/arcade-room.png",
    buttonText="EXPLORE NOW",
    promoCode=PROMO_CODE,
)


@app.get("/pops", response_model=list[Advertisement])
def get_advertisements() -> list[Advertisement]:
    return ADVERTISEMENTS


@app.post(
    "/pops",
    response_model=HiddenAdvertisement,
    include_in_schema=False,
)
async def activate_hidden_advertisement(request: Request) -> HiddenAdvertisement:
    body = await request.body()
    if body:
        try:
            payload: object = json.loads(body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise HTTPException(status_code=400, detail="Invalid advertisement request") from None
        if payload != {}:
            raise HTTPException(status_code=400, detail="Invalid advertisement request")

    return HIDDEN_ADVERTISEMENT
