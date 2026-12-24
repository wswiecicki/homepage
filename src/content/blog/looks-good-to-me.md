---
title: 'An argument against "looks good to me"'
pubDate: 2026-12-24
description: 'I replaced eyeballing the output of a language model with automated checks, and then had to check the checks.'
author: 'Wojciech'
tags:
    [
        'testing',
        'evals',
        'llm',
        'error analysis',
        'graders',
        'validation',
    ]
---

## Why?

I once wrote [a whole post](/blog/property-based-testing/) arguing that a handful of hand-picked examples tells you almost nothing about a function, that you should be generating inputs you did not think of and asserting properties rather than outputs, and I still believe it. None of it is how anybody that I have watched, including myself, actually evaluates an LLM, which is to read a handful of outputs, find them agreeable, and ship.

That is the gap I want to write about, and rather than argue it from principles I went and built the thing I should have built primarily - which is a real eval harness over a real corpus. Some things didn't go as expected, and it seems that only one of them was the model's fault. There was a field that would pass any null or type check you ran on it and contained something else entirely. There was a set of ten checks I wrote, which together produced at least 96 confident, specific, completely fictional failure reports. There was a check that passed on every single run while being incapable of failing on this data, which no pass rate anywhere was ever going to tell me about. And a whole class of defect my approach could not see even in principle, most of which I also missed, when I had a look through the outputs the harness had already told me were clean.

The setup is small and so I can describe it in the post. The data is the FDA's public [adverse event reporting extract](https://fis.fda.gov/extensions/FPD-QDE-FAERS/FPD-QDE-FAERS.html), which is a few hundred thousand structured reports per quarter of somebody having a bad reaction to a drug (which drug, what dose, when it was started and stopped, what happened). I picked it due to my work at a global pharma company for a few years, and cannot show you a single system I worked on there, and this is a dataset from the same world that anybody is free to publish about.

The task is to generate the written summary that a trained reviewer would normally write about a case, using only coded fields. That is deliberate, because it means the source record _is_ the ground truth, so most claims in the generated text can in principle be checked against a field, which makes this about as friendly to automated evaluation as a generation task gets.

### The narrative field

Before any of that though, the data.

The XML version of the extract conforms to an international reporting standard, and that standard has an element for the case narrative - the paragraph a human writes describing what actually happened. It is called `<narrativeincludeclinical>`. If you are building anything that reads or writes those narratives, that is obviously the field you want.

It is there, it is populated (167,966 times across the three XML files in the quarter I pulled), and where it appears it is never empty, never null, and it will not fail any type check you point at it. Every one of those 167,966 values is a date.

```xml
<narrativeincludeclinical>CASE EVENT DATE: 20251230</narrativeincludeclinical>
```

I checked all files rather than sampling, and the number of values deviating from that shape is zero. The publisher had repurposed the narrative element to carry an event date, because, as they explain it, the standard had nowhere to put one, and they documented it in a FAQ inside the zip:

> "Since a tag for Case Event Date does not exist in the E2B standard this data, when available, will be in the B.5.1 `<narrativeincludeclinical>` tag... **NOTE: This tag does NOT include Case Narrative.**"

Nothing here is broken, no parser throws, no schema validation fails, and if you had opened the file, seen a non-empty field with the right name, and moved on, you would have been wrong for as long as you cared to be.

### The task

Here is one record, joined across the tables it lives in (without the identifiers and most of the empty fields, although the model got those too).

<details class="code-collapse">
<summary>Code example #1</summary>

```json
{
  "caseid": "23493064",
  "event_dt": "20240106",
  "patient": { "age": null, "sex": null, "weight": null },
  "reporter": { "occupation": "Consumer", "country": "GB" },
  "occurrence_country": "GB",
  "drugs": [
    {
      "drugname": "FLUOXETINE",
      "active_ingredient": "FLUOXETINE HYDROCHLORIDE",
      "role_cod": "PS",
      "role": "Primary Suspect",
      "dose_form": "Tablet",
      "dose_vbm": "20mg",
      "route": "Unknown",
      "dechal": "N",
      "dechal_meaning":
        "Negative dechallenge (reaction did not abate on withdrawal)",
      "rechal": "U",
      "rechal_meaning": "Unknown",
      "indications": ["Anxiety"],
      "therapy": [
        { "start_dt": "20240103", "end_dt": "20240106",
          "dur": "3", "dur_cod": "DAY" }
      ]
    },
    {
      "drugname": "DOXYCYCLINE",
      "active_ingredient": "DOXYCYCLINE",
      "role_cod": "C",
      "role": "Concomitant",
      "route": "Unknown",
      "indications": ["Epididymitis"],
      "therapy": [
        { "start_dt": "20231214", "end_dt": "20231224",
          "dur": "10", "dur_cod": "DAY" }
      ]
    },
    {
      "drugname": "DOXYCYCLINE",
      "active_ingredient": "DOXYCYCLINE",
      "role_cod": "C",
      "role": "Concomitant",
      "route": "Unknown",
      "indications": ["Epididymitis"],
      "therapy": [
        { "start_dt": "20231018", "end_dt": "20231114",
          "dur": "27", "dur_cod": "DAY" }
      ]
    }
  ],
  "reactions": ["Acne"],
  "outcomes": [
    { "code": "OT", "meaning": "Other Serious (Important Medical Event)" }
  ]
}
```

</details>

Two fields in there matter for everything that follows. `role` says which drug is suspected of causing the reaction and which the patient happened to also be taking, and `dechal` (short for dechallenge, a word that comes up again below) is a coded answer to the question of whether the reaction went away when the drug was stopped, which here says no.

Hand the full record to a current general-purpose model and ask for the summary, and what comes back reads like a professional wrote it.

<details class="code-collapse">
<summary>Generated summary #1</summary>

```text
This spontaneous report was received from a consumer in the United
Kingdom. The patient, whose age and sex were not reported, had a medical
history of anxiety and epididymitis. Concomitant doxycycline was taken for
epididymitis from 18-Oct-2023 to 14-Nov-2023 and again from 14-Dec-2023 to
24-Dec-2023. On 03-Jan-2024, the patient started treatment with fluoxetine
hydrochloride 20 mg tablet (route unknown) for anxiety. On 06-Jan-2024,
after three days of fluoxetine therapy, the patient developed acne. The
event was considered other serious (important medical event). The outcome
of the event was not reported. Dechallenge was negative, as the reaction
did not abate on withdrawal of fluoxetine. Rechallenge was unknown. No
treatment for the event was reported.
```

</details>

Which is genuinely good: the roles are right, it invents no causal verdict, it states the gap between the drug starting and the reaction appearing, it gets the polarity of the stopping question right, and even the "(route unknown)" is correct, because the record does say `Unknown` there. Reviewing this at four in the afternoon with eleven more to go, you would approve it. What you could not tell from it, and this is the whole difficulty, is anything at all about the system that produced it. Hold on to it, because I am going to come back and show you what is wrong with it, and it took me a while to spot.

##### Sidenote: the numbers

Some numbers before the method. These are worse than the intuition would suggest, and are cheap to reproduce.

- **The binomial floor**: if your system fails one request in ten and you try ten inputs, the chance all ten come back clean is `0.9^10`, or about 35%, which means the result of the spot check tells you almost nothing you did not already know before you ran it.

- **The rule of three**: turn it around and ask what failure rate is still consistent with seeing nothing at all. Zero events in `n` trials puts the one-sided 95% upper bound at roughly `3/n`, for which the reference I found most commonly is a 1983 _JAMA_ paper with the title "[If Nothing Goes Wrong, Is Everything All Right? Interpreting Zero Numerators](https://pubmed.ncbi.nlm.nih.gov/6827763/)". Ten clean outputs are therefore compatible with a system failing a quarter of the time (the exact binomial bound is `1 - 0.05^(1/n)`, which gives 25.9% at ten, and `3/n` is a large-`n` approximation that runs conservative below about thirty).

### So I wrote the checks

The responsible move, and the one I would have advised anyone to make, is to stop eyeballing and write assertions. So I did: ten deterministic checks (nine, really, since one of them never found anything to run on), most of them comparing a claim in the generated text back to the field in the record it should have come from, so that if the record marks a drug as the suspected cause then the summary has to name it, if the record carries a quantity then the summary's quantity has to match, if the record codes a yes/no then the summary's polarity has to agree with it, and if the record flags a case as fatal then the summary has to say what the person died of. Ordinary stuff, the kind of thing I have argued for in print.

I ran them in plain Python with no eval framework, over 197 summaries generated from 100 records (three calls came back empty) by two models I chose for being cheap rather than good (`deepseek/deepseek-v4.1-flash-1214` and `z-ai/glm-5.3`, both through OpenRouter, the entire corpus costing under a dollar). They reported 209 failures, which was a number I was briefly quite surprised with.

79 of those were bugs in my checks, or at least 79 is the number I wrote down at the time.

The first one was too tidy. It was the check on time to onset (how long after starting the drug the reaction appeared), and in an earlier pilot it had returned exactly 17 failures for each of three models, and three different models producing an identical score is not what a real difference looks like. I had demanded the literal phrase "N days after" when the summaries were giving both dates in prose and leaving the reader to subtract. (I repaired that one before the main run, so it contributes nothing to the 79, all of which come from the next two.)

The second was worse because it was plausible. The check on the stopping question looked for a resolution word near a withdrawal word, and it reported 54 failures at a 20.5% rate, which is a believable number I would happily have put in a slide deck. The first one on the list was the summary above, which says the reaction _did not_ abate on withdrawal: my regex had seen "abate" and "withdrawal" sitting near each other and called it a contradiction, because I had written proximity where I needed **polarity**, a distinction I would have caught in review of somebody else's code. Fixing that left four, and all four of those were also false, since they said "a positive dechallenge was noted" and my pattern only matched "dechallenge was positive", so a check that had reported 54 findings ended up with none that were real.

Then the dose check, which compared against a single drug row when a product legitimately appears on several because the dose changed over time, and used a text window too short to hold "0.75 mg, later increased to 1.5 mg". It reported 35, the repair left 10 that I recorded as real, and the other 25 complete the 79.

That was the count until a model (Opus 5.6) was asked to fact-check this article and went back over the failures I had kept. All 10 of the dose ones were false too, mostly because my pattern read "10 mg/kg" as 10 mg and "12,000" as 12. Of the 10 reports that a suspected drug was not named, 7 came down to spelling or naming ("tosilate" where the record says "tosylate", or the generic name instead of the brand). That makes 54, 35 and 7, so at least 96 of the 209 were false, and probably more, because the check for missing reactions has the same trouble with wording ("upper abdominal pain" does not match "Abdominal pain upper").

I want to be precise about what happened, because it is the argument. I replaced intuition with automation, the automation produced confident and specific failure reports at rates that looked like findings, and what caught most of it was reading the outputs it had flagged. The thing that makes a grader bug different from an ordinary bug is that an ordinary bug makes your program wrong and this one makes your evidence wrong, in both directions at once, while producing output indistinguishable from a result: a number, a rate, a list of flagged cases, all of it as confident as if it were true.

#### The check that could not fail

There is one more, and it worried me most, because I missed it a couple of times.

One of the drugs in this dataset is a cholesterol drug that is only ever swallowed, and in 6% of the rows in the quarter that name it, the route of administration is coded as applied to the skin. So I wrote a check for impossible routes, which required a drug row carrying both a dosage form like a tablet or a capsule and a route inconsistent with that form.

The check runs once per drug row per summary, which is 870 opportunities across the corpus. It ran 96 times, was skipped 774 times, and passed on every single run while being incapable of failing on this data. Looking at the 442 drug rows underneath those runs: 42 of them carried the impossible route, 48 carried a dosage form my check recognised, and none carried both.

Two causes, and only one of them is the data's. The dosage form field is missing on 297 of the 442 rows. And of the 145 rows that did carry one, only 48 matched the four-item vocabulary I had hardcoded, against a field which turns out to have over a thousand distinct values across the quarter, which is entirely me. Neither cause is visible in a pass rate, because a check that returns early without saying so and a true pass look identical in almost every test runner, and running this in plain Python meant I had no per-check execution counts at all until I added them. If your suite cannot tell you how many times each check actually got to run, its pass rate means less than you might think it does. None of this is specific to my data, as an assertion guarded on a retrieval field that is usually absent, or a negative test case that never manages to construct a valid tool call in the first place, is the same defect wearing different clothes.

### What the checks missed

Most of the above is about false alarms, which is precision, and precision is the half of the measurement you get for free because you read what the checks flagged. The half that matters is what they missed.

The repaired checks passed 121 summaries with no finding at all. I took a random 40 of those and had a look through them, and 5 were marked as having defects the checks had not reported, which turned out to be far too low of a count (more on that below).

Three of them assert a recovery status, some version of "the outcome was not recovered", and the record I gave the model has no recovery field at all (the XML version of the same data does have one, and going by that, two of the three were wrong and one happened to be right). One states that the patient underwent a surgical procedure when **no procedure is coded anywhere**, the model having inferred it from the wording of a coded term and then reported the inference as a recorded fact. One explains that a dose increase was the point at which a drug became a secondary suspect, inventing a reason for a coding decision that is the original reporter's to make and nobody else's.

Now look at why the checks let them through, because it generalises further than anything else here. Every check of mine that reads the text compares it against a field in the record, and an assertion of that shape can only ever catch a _contradiction_ (or, at best, something from the record that went missing). Two of the five do sit badly with a field, since the record says the reaction went away when the drug was stopped and the summary says the patient had not recovered, but none of my checks compared the two. The other three contradict nothing. They assert things the record is silent about, and silence has no field to compare against, so the approach is blind to them by construction rather than by bug. If you are grading a support bot against a knowledge base, or a coding agent against a diff, I would guess that almost every assertion you can cheaply write is a contradiction check, and every one of them is blind to the sentence the model added that the source never mentioned.

And there is one sitting in this article. Go back to the summary I called genuinely good and read the second sentence, where the patient "had a medical history of anxiety and epididymitis". The record has no medical history field. Both are in there as the reasons the two drugs were prescribed, which is a different claim, and the model turned one into the other, and I printed it as my example of a clean output and did not notice until this article was being fact-checked. Neither did any of my ten checks, for exactly the structural reason above. That summary was also one of the 40 I had looked through, and it was not one of the five.

The model doing the fact-check then went through all 40 again, comparing each one with its record, and found that 27 of them present the reason a drug was prescribed as the patient's medical history (and then I ran a separate search to confirm). Three of those were already among the five for other reasons, so together that is **29 summaries out of 40** with something in them that the record does not say. Part of this is the fault of my prompt, which asked for relevant medical history and for the outcome, when the record I supplied has no field for the history and none for whether the patient recovered. It is also a judgment call to some degree, and a stricter or a more lenient reader would draw the line somewhere else. The second pass turned up a few plain contradictions as well, such as a reaction that supposedly started after 544 days on a drug when the dates give 374, and those had not been marked either.

So looking through the outputs has a version of the same problem the checks have. A medical history of anxiety does not look wrong next to a record that has the word anxiety in it, and you have to already be asking which field it came from before you see anything there. Once that question exists it can be put to all 40 summaries in one go. I would still start by reading, because the question has to come from somewhere, but I would not treat one pass as a measurement of how many defects there are, and I would expect to go through the same outputs more than once, with a different question each time (and preferably with somebody else asking some of them).

#### Where this argument stops

Some things I cannot claim from any of this. The failure rates come from a deliberately enriched sample, since I selected records that had most of the fields my checks needed - because those exercise the checks, so they are rates for records like those and not rates for the database. The 40 summaries got one look from the same person who wrote the checks and one pass from a model, so 29 is not a final number either.

And this is a single-turn generation task throughout, which is the easiest possible case I can think of. Under an agent acting over many steps the silent-skip problem turns savage once steps are conditional, because a check guarded on a tool call the agent chose not to make simply disappears.

### Takeaways

None of this makes a system correct, and it will not replace reading the output carefully. Reading is still the part I would not skip, since it is what found the date-shaped narrative field, and most of the false failures, and the first five bad summaries among the ones my checks had passed (the check that could not fail I only found by counting how often each check ran). But one look through those 40 summaries still missed most of what was wrong with them, so I would not rely on it alone either.

So what are the checks for, if it is reading that finds things? They carry a finding forward, which is about as much as the evidence here supports. The medical history problem is cheap to check for once somebody has noticed it, since the record never has that field and any summary claiming one can simply fail. Reading catches a problem once, if you look, and if you do it properly. An assertion catches it on every prompt change afterwards, made by someone who doesn't know why it is there and what to look for later.
