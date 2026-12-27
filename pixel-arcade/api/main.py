from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Pixel Arcade API")


class Advertisement(BaseModel):
    id: str
    title: str
    description: str
    image: str
    buttonText: str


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


@app.get("/pops", response_model=list[Advertisement])
def get_advertisements() -> list[Advertisement]:
    return ADVERTISEMENTS
