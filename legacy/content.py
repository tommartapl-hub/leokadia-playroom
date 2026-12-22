"""Single source of truth for every word the app speaks or shows."""

NUM_EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
          'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
          'eighteen', 'nineteen', 'twenty']
NUM_PL = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć',
          'dziesięć', 'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście',
          'szesnaście', 'siedemnaście', 'osiemnaście', 'dziewiętnaście', 'dwadzieścia']

ANIMALS = [
    # id, emoji code, en, pl, sound en, sound pl
    ('dog', '1f436', 'Dog', 'Pies', 'Woof woof!', 'Hau hau!'),
    ('cat', '1f431', 'Cat', 'Kot', 'Meow!', 'Miau!'),
    ('cow', '1f42e', 'Cow', 'Krowa', 'Moo!', 'Muuu!'),
    ('duck', '1f986', 'Duck', 'Kaczka', 'Quack quack!', 'Kwa kwa!'),
    ('pig', '1f437', 'Pig', 'Świnka', 'Oink oink!', 'Chrum chrum!'),
    ('sheep', '1f411', 'Sheep', 'Owca', 'Baa baa!', 'Beee!'),
    ('frog', '1f438', 'Frog', 'Żaba', 'Ribbit!', 'Kum kum!'),
    ('horse', '1f434', 'Horse', 'Koń', 'Neigh!', 'Iihaha!'),
    ('chicken', '1f414', 'Chicken', 'Kura', 'Cluck cluck!', 'Ko ko ko!'),
    ('owl', '1f989', 'Owl', 'Sowa', 'Twit twoo!', 'Hu hu!'),
]

COLOURS = [
    # id, hex, en, pl (one), pl (plural, for "balony")
    ('red', '#ff3b5c', 'red', 'czerwony', 'czerwone'),
    ('blue', '#2f7bff', 'blue', 'niebieski', 'niebieskie'),
    ('green', '#2fbf4a', 'green', 'zielony', 'zielone'),
    ('yellow', '#ffd21f', 'yellow', 'żółty', 'żółte'),
    ('purple', '#9b4dff', 'purple', 'fioletowy', 'fioletowe'),
    ('orange', '#ff8a1f', 'orange', 'pomarańczowy', 'pomarańczowe'),
    ('pink', '#ff6fcf', 'pink', 'różowy', 'różowe'),
]

SHAPES = [
    ('circle', 'circle', 'koło', 'Koło'),
    ('square', 'square', 'kwadrat', 'Kwadrat'),
    ('triangle', 'triangle', 'trójkąt', 'Trójkąt'),
    ('star', 'star', 'gwiazdka', 'Gwiazdka'),
    ('heart', 'heart', 'serce', 'Serce'),
    ('moon', 'moon', 'księżyc', 'Księżyc'),
]

# Things to count. id, emoji code
CRITTERS = [('chick', '1f425'), ('ladybird', '1f41e'), ('fish', '1f420'), ('apple', '1f34e'),
            ('strawberry', '1f353'), ('bee', '1f41d'), ('butterfly', '1f98b'), ('duckling', '1f986'),
            ('star', '2b50'), ('balloon', '1f388')]

PRAISE = [('Well done!', 'Brawo!'), ('Great job!', 'Świetnie!'), ('Yes!', 'Tak!'),
          ('Amazing!', 'Wspaniale!'), ('Brilliant!', 'Super!'), ('Perfect!', 'Doskonale!')]

PHRASES = {
    'hello': ("Hello Leokadia! Let's play!", 'Cześć, Leokadio! Bawimy się!'),
    'home': ('Home!', 'Do domu!'),
    't_count': ("Let's count!", 'Liczymy!'),
    't_find': ('Find the number!', 'Znajdź liczbę!'),
    't_howmany': ('How many?', 'Ile jest?'),
    't_animals': ('Animals!', 'Zwierzęta!'),
    't_colours': ('Colours!', 'Kolory!'),
    't_shapes': ('Shapes!', 'Kształty!'),
    't_stickers': ('My stickers!', 'Moje naklejki!'),
    'tapcount': ('Tap to count!', 'Dotknij i licz!'),
    'tryagain': ('Try again!', 'Spróbuj jeszcze raz!'),
    'sticker': ('You got a sticker!', 'Masz naklejkę!'),
    'break': ('Time for a little break. Bye bye!', 'Czas na małą przerwę. Pa pa!'),
    'fivestars': ('Five stars!', 'Pięć gwiazdek!'),
    'fiveballoons': ('Five balloons!', 'Pięć balonów!'),
    'count10': ('Ten! Well done!', 'Dziesięć! Brawo!'),
    'count20': ('Twenty! Well done!', 'Dwadzieścia! Brawo!'),
    'listen': ('Listen!', 'Posłuchaj!'),
    'whereis': ('Where is it?', 'Gdzie jest?'),
}


# ---------- v2 additions ----------
VEHICLES = [
    # id, emoji, en, pl, sound en, sound pl, pl for "Gdzie jest ...?"
    ('car', '1f697', 'Car', 'Autko', 'Beep beep!', 'Brum brum!', 'autko'),
    ('train', '1f682', 'Train', 'Pociąg', 'Choo choo!', 'Ciuch ciuch!', 'pociąg'),
    ('plane', '2708', 'Plane', 'Samolot', 'Zoom!', 'Wziuuum!', 'samolot'),
    ('boat', '26f5', 'Boat', 'Łódka', 'Toot toot!', 'Tu tu!', 'łódka'),
    ('bus', '1f68c', 'Bus', 'Autobus', 'Ding ding!', 'Dzyń dzyń!', 'autobus'),
    ('fire', '1f692', 'Fire engine', 'Wóz strażacki', 'Nee naw!', 'Ijo ijo!', 'wóz strażacki'),
    ('tractor', '1f69c', 'Tractor', 'Traktor', 'Chug chug!', 'Pyr pyr!', 'traktor'),
    ('heli', '1f681', 'Helicopter', 'Helikopter', 'Whirr!', 'Wrrrr!', 'helikopter'),
]
FEED = [
    # animal id, animal emoji, food id, food emoji, en prompt, pl prompt, food en, food pl
    ('bunny', '1f430', 'carrot', '1f955', 'Feed the bunny a carrot!', 'Nakarm króliczka marchewką!', 'Carrot!', 'Marchewka!'),
    ('monkey', '1f435', 'banana', '1f34c', 'Feed the monkey a banana!', 'Nakarm małpkę bananem!', 'Banana!', 'Banan!'),
    ('mouse', '1f42d', 'cheese', '1f9c0', 'Feed the mouse some cheese!', 'Nakarm myszkę serem!', 'Cheese!', 'Ser!'),
    ('bear', '1f43b', 'honey', '1f36f', 'Feed the bear some honey!', 'Nakarm misia miodem!', 'Honey!', 'Miód!'),
    ('puppy', '1f436', 'bone', '1f9b4', 'Feed the puppy a bone!', 'Nakarm pieska kostką!', 'Bone!', 'Kostka!'),
]
BODY = [
    # id, en name, pl name, en question, pl question
    ('nose', 'Nose!', 'Nos!', 'Where is the nose?', 'Gdzie jest nos?'),
    ('eyes', 'Eyes!', 'Oczy!', 'Where are the eyes?', 'Gdzie są oczy?'),
    ('mouth', 'Mouth!', 'Buzia!', 'Where is the mouth?', 'Gdzie jest buzia?'),
    ('ears', 'Ears!', 'Uszy!', 'Where are the ears?', 'Gdzie są uszy?'),
    ('hair', 'Hair!', 'Włosy!', 'Where is the hair?', 'Gdzie są włosy?'),
]
# Opposites use masculine nouns so "Który jest duży?" is always right.
BIGSMALL = ['1f418', '1f9f8', '1f415', '1f408', '1f981']
FAMILY = [
    ('mama', 'Mummy!', 'Mama!'), ('tata', 'Daddy!', 'Tata!'), ('babcia', 'Grandma!', 'Babcia!'),
    ('dziadek', 'Grandad!', 'Dziadek!'), ('brother', 'Brother!', 'Brat!'), ('sister', 'Sister!', 'Siostra!'),
    ('me', "It's you, Leokadia!", 'To ty, Leokadio!'),
]
NUM_PL_GEN = ['', 'jednego', 'dwóch', 'trzech', 'czterech', 'pięciu', 'sześciu', 'siedmiu', 'ośmiu', 'dziewięciu',
              'dziesięciu', 'jedenastu', 'dwunastu', 'trzynastu', 'czternastu', 'piętnastu', 'szesnastu',
              'siedemnastu', 'osiemnastu', 'dziewiętnastu', 'dwudziestu']
PHRASES.update({
    'tab_numbers': ('Numbers!', 'Liczby!'), 'tab_words': ('Words!', 'Słowa!'),
    'tab_art': ('Colours and shapes!', 'Kolory i kształty!'), 'tab_family': ('My family!', 'Moja rodzina!'),
    't_train': ('Number train!', 'Pociąg z liczbami!'), 'train_go': ('All aboard! Choo choo!', 'Wsiadamy! Ciuch ciuch!'),
    't_bubbles': ('Pop in order!', 'Po kolei!'), 'bubbles_go': ('Pop the bubbles in order!', 'Przebijaj bańki po kolei!'),
    't_body': ('My face!', 'Moja buzia!'), 't_vehicles': ('Vehicles!', 'Pojazdy!'),
    't_food': ('Feeding time!', 'Karmimy!'), 'yum': ('Yum yum!', 'Mniam mniam!'),
    't_opposites': ('Big and small!', 'Duży i mały!'), 'which_big': ('Which one is big?', 'Który jest duży?'),
    'which_small': ('Which one is small?', 'Który jest mały?'), 'big': ('Big!', 'Duży!'), 'small': ('Small!', 'Mały!'),
    't_paint': ("Let's paint!", 'Malujemy!'), 'paint_go': ('Pick a colour and paint!', 'Wybierz kolor i maluj!'),
    'c_rainbow': ('Rainbow!', 'Tęcza!'),
    't_memory': ('Find the pairs!', 'Znajdź pary!'), 'memory_go': ('Find two the same!', 'Znajdź dwa takie same!'),
    'match': ('A pair!', 'Para!'),
    't_family': ("Who's this?", 'Kto to jest?'),
})


def all_clips():
    """key -> (english, polish)"""
    c = dict(PHRASES)
    for i in range(1, 21):
        c[f'n{i}'] = (NUM_EN[i].capitalize() + '!', NUM_PL[i].capitalize() + '!')
        c[f'find{i}'] = (f'Find {NUM_EN[i]}!', f'Znajdź {NUM_PL[i]}!')
        c[f'thats{i}'] = (f"That's {NUM_EN[i]}.", f'To jest {NUM_PL[i]}.')
    for k, (en, pl) in enumerate(PRAISE):
        c[f'praise{k}'] = (en, pl)
    for a in ANIMALS:
        c[f'a_{a[0]}'] = (f'{a[2]}! {a[4]}', f'{a[3]}! {a[5]}')
        c[f'where_{a[0]}'] = (f'Where is the {a[2].lower()}?', f'Gdzie jest {a[3].lower()}?')
    for col in COLOURS:
        c[f'c_{col[0]}'] = (col[2].capitalize() + '!', col[3].capitalize() + '!')
        c[f'pop_{col[0]}'] = (f'Pop the {col[2]} balloons!', f'Przebij {col[4]} balony!')
    for s in SHAPES:
        c[f's_{s[0]}'] = (s[1].capitalize() + '!', s[3] + '!')
        c[f'where_s_{s[0]}'] = (f'Where is the {s[1]}?', f'Gdzie jest {s[2]}?')
    for a in ANIMALS:
        c[f'an_{a[0]}'] = (a[2] + '!', a[3] + '!')
    for v in VEHICLES:
        c[f'v_{v[0]}'] = (f'{v[2]}! {v[4]}', f'{v[3]}! {v[5]}')
        c[f'where_v_{v[0]}'] = (f'Where is the {v[2].lower()}?', f'Gdzie jest {v[6]}?')
    for f in FEED:
        c[f'feed_{f[0]}'] = (f[4], f[5])
        c[f'f_{f[2]}'] = (f[6], f[7])
    for b in BODY:
        c[f'b_{b[0]}'] = (b[1], b[2])
        c[f'where_b_{b[0]}'] = (b[3], b[4])
    for i in range(3, 21):
        c[f'countto{i}'] = (f'Count to {NUM_EN[i]}!', f'Policz do {NUM_PL_GEN[i]}!')
    for f in FAMILY:
        c[f'fam_{f[0]}'] = (f[1], f[2])
    return c


if __name__ == '__main__':
    print(len(all_clips()))
