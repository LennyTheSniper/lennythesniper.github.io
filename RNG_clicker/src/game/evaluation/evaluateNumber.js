import { RULES } from "./rules/index.js";
import { BADGE_FAMILY_BY_ID } from "./badgeFamilies.js";
import { getRarityTier } from "./rarity.js";

export function evaluateNumber(number) {
    const matchedRules = [];

    for (const rule of RULES) {
        const match = rule(number);

        if (match !== null) {
            matchedRules.push({ ...match, family: BADGE_FAMILY_BY_ID.get(match.id) || null });
        }
    }

    // The source calculator uses local else-if chains, not global badge-family
    // exclusivity. Most rewards stack, so preserve all matches here; specific
    // source branches are encoded below as explicit suppressions.
    const awardedRules = [...matchedRules];

    const suppress = (ids) => {
        for (let i = awardedRules.length - 1; i >= 0; i--) {
            if (ids.has(awardedRules[i].id)) awardedRules.splice(i, 1);
        }
    };
    const has = id => matchedRules.some(match => match.id === id);
    const s = String(number);
    const digits = [...s];

    // Mutually exclusive pair-family checks, in the original if/else order.
    if (has("contiguous-three-pair")) suppress(new Set(["framed-pair", "framed-double", "three-pair", "contiguous-two-pair", "two-pair", "contiguous-pair", "pair"]));
    else if (has("framed-pair")) suppress(new Set(["framed-double", "three-pair", "contiguous-two-pair", "two-pair", "contiguous-pair", "pair"]));
    else if (has("framed-double")) suppress(new Set(["three-pair", "contiguous-two-pair", "two-pair", "contiguous-pair", "pair"]));
    else if (has("three-pair")) suppress(new Set(["contiguous-two-pair", "two-pair", "contiguous-pair", "pair"]));
    else if (has("contiguous-two-pair")) suppress(new Set(["two-pair", "contiguous-pair", "pair"]));
    else if (has("two-pair")) suppress(new Set(["contiguous-pair", "pair"]));
    else if (has("contiguous-pair")) suppress(new Set(["pair"]));

    // Original three-of-a-kind/quad branch.
    if (has("five-of-a-kind")) suppress(new Set(["framed-quad", "framed-triple", "four-of-a-kind", "three-of-a-kind"]));
    else if (has("framed-quad")) suppress(new Set(["framed-triple", "four-of-a-kind", "three-of-a-kind"]));
    else if (has("framed-triple")) suppress(new Set(["four-of-a-kind", "three-of-a-kind"]));
    else if (has("four-of-a-kind")) suppress(new Set(["three-of-a-kind"]));

    // The calculator's broad alternator pattern has its own branch from flush.
    if (has("flush")) suppress(new Set(["alternator"]));
    if (has("hills")) suppress(new Set(["dunes"]));
    const peakOrder=["valley","mountain","canyon","mesa"];
    const peakWinner=peakOrder.find(has);
    if(peakWinner) suppress(new Set(peakOrder.filter(id=>id!==peakWinner)));
    // These source branches award just the first matching reward.
    if (has("double-hop")) suppress(new Set(["hopscotch"]));
    if (has("mini-echo")) suppress(new Set(["rhyme"]));
    if (has("paired-bookends")) suppress(new Set(["bookends", "mirror-bookends"]));
    else if (has("bookends")) suppress(new Set(["mirror-bookends"]));
    if (has("palindrome")) suppress(new Set(["pocket-mirror"]));
    if (has("firefly")) suppress(new Set(["duality"]));
    if (has("five-of-a-kind")) suppress(new Set(["framed-quad", "framed-triple", "four-of-a-kind", "three-of-a-kind"]));
    if (has("contiguous-full-house")) suppress(new Set(["full-house"]));
    if (has("royal-flush")) suppress(new Set(["straight-flush", "straight"]));
    else if (has("straight-flush")) suppress(new Set(["straight"]));
    if (has("sequence-six")) suppress(new Set(["cascade", "waterfall"]));
    if (has("cascade") || has("waterfall")) suppress(new Set(["even-spacing"]));
    if (has("decay")) suppress(new Set(["slopes"]));
    if (has("ascension")) suppress(new Set(["steps"]));
    if (["sequence-six","cascade","waterfall","even-spacing","crescendo"].some(has)) suppress(new Set(["even-spacing-absolute"]));
    if (["cascade","waterfall","crescendo","even-spacing","even-spacing-absolute"].some(has)) suppress(new Set(["turtle"]));
    if (["sequence-six","cascade","waterfall","sequence-four"].some(has)) suppress(new Set(["scramble"]));
    if (["sequence-six","cascade","waterfall","crescendo","even-spacing","even-spacing-absolute","turtle"].some(has)) suppress(new Set(["sequence-four"]));
    if (has("four-consecutive-numbers")) suppress(new Set(["four-consecutive-contains", "four-consecutive-scrambled"]));
    else if (has("four-consecutive-contains")) suppress(new Set(["four-consecutive-scrambled"]));
    const fourConsecutive=["four-consecutive-numbers","four-consecutive-contains","four-consecutive-scrambled"];
    if(fourConsecutive.some(has))suppress(new Set(["three-consecutive-numbers","three-consecutive-contains","three-consecutive-scrambled","two-consecutive-numbers","consecutive-contains","consecutive-nearby"]));
    if(has("three-consecutive-numbers"))suppress(new Set(["three-consecutive-contains"]));
    const blocksTwoContains=["four-consecutive-numbers","four-consecutive-contains","four-consecutive-scrambled","three-consecutive-numbers","three-consecutive-contains","three-consecutive-scrambled","two-consecutive-numbers"];
    if(blocksTwoContains.some(has))suppress(new Set(["consecutive-contains"]));
    const higherConsecutive=["four-consecutive-numbers","four-consecutive-contains","four-consecutive-scrambled","three-consecutive-numbers","three-consecutive-contains","three-consecutive-scrambled","two-consecutive-numbers","consecutive-contains"];
    if(higherConsecutive.some(has))suppress(new Set(["consecutive-nearby"]));
    const metronomeBlocked=["sequence-six","four-consecutive-numbers","four-consecutive-contains","four-consecutive-scrambled","three-consecutive-numbers","three-consecutive-contains","cascade","waterfall","even-spacing","even-spacing-absolute","sequence-four","turtle","scramble"];
    if(metronomeBlocked.some(has))suppress(new Set(["metronome"]));
    if((has("metronome")&&!has("three-consecutive-numbers"))||has("crescendo"))suppress(new Set(["mini-scramble"]));
    const sequenceThreeBlocked=["sequence-six","sequence-four","turtle","scramble","cascade","waterfall","even-spacing-absolute","metronome","crescendo"];
    if(sequenceThreeBlocked.some(has))suppress(new Set(["sequence-three"]));
    if (["semi-eon","eon","deep-void-5","semi-epoch","epoch","deep-void-4","semi-millennium","millennium","deep-void-3","semi-century","century","deep-void"].some(has)) {
        const priority=["semi-eon","eon","deep-void-5","semi-epoch","epoch","deep-void-4","semi-millennium","millennium","deep-void-3","semi-century","century","deep-void"];
        const winner=priority.find(has);
        suppress(new Set(priority.filter(id=>id!==winner)));
        if(winner!=="clean") suppress(new Set(["clean"]));
    }
    const nineSuffix=["quint-nine","quad-nine","triple-nine","double-nine"];
    const nineWinner=nineSuffix.find(has);
    if(nineWinner) suppress(new Set(nineSuffix.filter(id=>id!==nineWinner)));
    const contiguousRun=["contiguous-sixes","contiguous-fives","contiguous-quads","contiguous-trips"];
    const runWinner=contiguousRun.find(has);
    if(runWinner) suppress(new Set(contiguousRun.filter(id=>id!==runWinner)));
    const powerChain=["13th-power","17th-power","19th-power","10th-power","11th-power","9th-power","8th-power","ouroboros","7th-power","6th-power","5th-power","4th-power","3rd-power","2nd-power"];
    const powerWinner=powerChain.find(has);
    if(powerWinner) suppress(new Set(powerChain.filter(id=>id!==powerWinner)));
    const namedGroups=[["exact-number","exact-boob","funny-number","always","golden-ratio","eulers-number","tau","pi","exact-boob"],
        ["exact-meaning","exact-hotbox","exact-botanist","botanist","meaning-of-life"],
        ["exact-six-seven","exact-brainrot","6767","six-seven"],
        ["exact-nice","exact-very-very-nice","very-nice","nice"],
        ["exact-eighty-six","eighty-six"],["exact-calendar","exact-groundhog-day","always","calendar"],
        ["exact-not-found","error-404"],["exact-devil","exact-infernal","devil"],
        ["exact-jackpot","exact-jackpot-six","jackpot-five","jackpot-four","jackpot"],
        ["exact-orientation","orientation"],["exact-emergency","exact-mayday","emergency"],["exact-leet","leet"],["exact-orwellian","big-brother"],["exact-hell","hell"],
        ["exact-full-day","eighty-six"],
        ["exact-80085","exact-boob","58008","80085","8008"], ["exact-universal-answer","deeper-meaning"]];
    for(const group of namedGroups){const winner=group.find(has);if(winner)suppress(new Set(group.filter(id=>id!==winner)));}
    if(has("botanist"))suppress(new Set(["meaning-of-life"]));
    if(has("58008"))suppress(new Set(["80085","8008"]));
    else if(has("80085"))suppress(new Set(["8008"]));
    if(has("eulers-number"))suppress(new Set(["e-slice-5","e-slice-4","e-slice-3"]));
    else if(has("e-slice-5"))suppress(new Set(["e-slice-4","e-slice-3"]));
    else if(has("e-slice-4"))suppress(new Set(["e-slice-3"]));
    if(has("pi"))suppress(new Set(["pi-slice-5","pi-slice-4","pi-slice-3"]));
    else if(has("pi-slice-5"))suppress(new Set(["pi-slice-4","pi-slice-3"]));
    else if(has("pi-slice-4"))suppress(new Set(["pi-slice-3"]));
    if(has("tau"))suppress(new Set(["tau-slice-5","tau-slice-4"]));
    else if(has("tau-slice-5"))suppress(new Set(["tau-slice-4"]));
    // Exact singleton and exact-number rewards are represented by their
    // dedicated exact rules; only suppress their ordinary thematic matches.
    const exactNumbers = new Set([42,67,69,86,101,365,404,420,666,777,911,1337,1984,7734,17776,80085,86400,365365,420420,424242,666666,676767,696969,777777,911911]);
    if (digits.length === 1) suppress(new Set(["single-digit"]));
    if (exactNumbers.has(number)) {
        suppress(new Set(["meaning-of-life","six-seven","nice","eighty-six","orientation","calendar","error-404","botanist","devil","jackpot","emergency","leet","big-brother","hell","58008","80085","8008","groundhog-day","always","funny-number","very-nice","deeper-meaning","6767","jackpot-six","mayday","e-slice-5","e-slice-4","e-slice-3","pi-slice-5","pi-slice-4","pi-slice-3","tau-slice-5","tau-slice-4"]));
    }

    // Exact matches do not suppress the separate late source bonuses.
    if (number === 424242) awardedRules.push({ id: "meaning-bonus", name: "Meaning of Life", ep: 2024, explanation: "Exact 424242 bonus." });
    if (number === 86400) awardedRules.push({ id: "eighty-six-bonus", name: "Eighty-Six", ep: 2024, explanation: "Exact 86400 bonus." });
    if (number === 42069 || number === 69420) {
        suppress(new Set(["botanist","nice","funny-numbers"]));
        awardedRules.push({ id: "funny-number-botanist-bonus", name: "Botanist and Nice", ep: 27030, explanation: "Exact funny-number bonuses." });
    }

    // The source awards Sequence (3) on these two rolls alongside its exact
    // four-number reward, despite the usual progression-family suppression.
    if ((number === 10987 || number === 78910) && !awardedRules.some(match => match.id === "sequence-three")) {
        awardedRules.push({ id: "sequence-three", name: "Sequence (3)", ep: 1716, explanation: "Source-specific sequence bonus." });
    }

    // The source calculator explicitly grants Jackpot on 17776 as a bonus.
    if (number === 17776) awardedRules.push({ id: "jackpot-bonus", name: "Jackpot", ep: 27027, explanation: "Special bonus for the exact roll 17776." });
    const totalEP = awardedRules.reduce((sum, match) => sum + match.ep, 0);
    const rarity = awardedRules.some(match => match.ep >= 100_000_000)
        ? "unique"
        : getRarityTier(totalEP);

    return {
        number,
        ep: totalEP,
        rarity,
        rules: awardedRules
    };
}

