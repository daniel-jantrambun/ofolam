# Multisport events

Code: `src/lib/multisport.ts`.

- **Detection**: activities that follow each other, the next one starting within 10 minutes of the end of the
  previous one (swim, T1, bike, T2, run). They are grouped in the browser.
- **In the list**: a single row that unfolds into its legs, named after the sequence of sports: triathlon,
  duathlon, swim & run, aquabike, or multisport otherwise. Each leg can still be opened on its own.
- **On the card**: every leg's route in its own color, on a shared projection; the total time, transitions
  included; one compact line per leg.
- Distance, pace and elevation are not shown for the whole event.
