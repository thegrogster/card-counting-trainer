# Card Counting Trainer

Learn to count cards at blackjack from zero, in your browser: https://thegrogster.github.io/card-counting-trainer/

- **Learn**: ten short lessons, from "why does counting work?" to a full shoe with a coach, plus two optional ones on counts that need no dividing: Red 7, and Big Five, a plan built for this trainer.
- **Drills**: card values, running count, deck countdown, true count, bet sizing, basic strategy, count-based plays, and the Red 7 and Big Five counts.
- **Practice table**: play with a coach that explains every bet and play, quizzes you, or stays quiet and reports at the end of the shoe. The coach can teach Hi-Lo, Red 7 or Big Five.
- **Calculators**: true count and bet, hand odds, table rating, bankroll and risk.
- **Do tutorials work?**: advice from other guides and nine counting systems, played out over simulated hands.

Play money only. No accounts, no tracking, no build step, no outside code. Open `index.html` and it runs.

## The method

Hi-Lo count, true count rounded down using the decks left to the nearest half, bets of 1, 2, 4, 6 or 8 units, and basic strategy with 15 count-based plays plus insurance at +3. In simulation (six decks, dealer stands on soft 17, double after split, three quarters dealt) it wins about 1.1 minimum bets per 100 hands, an edge of about 0.6%. The swings are far bigger than that.

**Big Five** is the trainer's own optional plan: 5 is +3; 3, 4 and 6 are +2; 2 and 7 are +1; 8 and 9 are 0; tens and aces are −2. Start at −4 per deck and don't divide. Bet 2, 4, 6 or 8 units from −4, 0, +4 and +8, and leave the shoe at 6 or more below the start. It wins about 2.5 minimum bets per 100 hands on the same table. Leaving bad shoes is worth about half of that, and the swings are bigger than with the Hi-Lo plan.

## Checking the numbers

- `node test.js` checks the strategy, the odds and the data.
- `node test.js play 10` plays 10 million hands following the trainer's own advice. Add `red7` or `big5` for the other plans, then a number of decks, then `leave` to walk away from bad shoes.
- `sim/` has the C++ simulator behind the calculators and the tutorial checks. `sim/build.ps1` builds it, `sim/claims.py`, `sim/guides.py` and `sim/score.py` score betting advice and whole counting systems from the saved results in `sim/out/`, and `sim/build-data.py` writes `data.js`.

## Please note

Counting in your head is legal in most places. Using a phone or other device to help you at a casino table is a crime in some, including Nevada. This is for practice at home.
