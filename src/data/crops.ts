// common crops cultivated in Batangas City and Region IV-A.
// aource references: DA-Region IV-A crop statistics, PSA crop area data.

export type Crop = {
    value: string;
    label: string;
};

export const CROPS: Crop[] = [
    // cereals / grains
    { value: "palay", label: "Palay (Rice)" },
    { value: "mais", label: "Mais (Corn)" },

    // root crops
    { value: "kamote", label: "Kamote (Sweet Potato)" },
    { value: "kamoteng-kahoy", label: "Kamoteng Kahoy (Cassava)" },
    { value: "gabi", label: "Gabi (Taro)" },

    // fruit trees
    { value: "saging", label: "Saging (Banana)" },
    { value: "niyog", label: "Niyog (Coconut)" },
    { value: "mangga", label: "Mangga (Mango)" },
    { value: "langka", label: "Langka (Jackfruit)" },
    { value: "bayabas", label: "Bayabas (Guava)" },
    { value: "papaya", label: "Papaya" },
    { value: "kalamansi", label: "Kalamansi" },

    // vegetables (legumes & pods)
    { value: "sitaw", label: "Sitaw (String Beans)" },
    { value: "bataw", label: "Bataw (Hyacinth Bean)" },
    { value: "monggo", label: "Monggo (Mung Bean)" },

    // vegetables (fruiting)
    { value: "ampalaya", label: "Ampalaya (Bitter Gourd)" },
    { value: "talong", label: "Talong (Eggplant)" },
    { value: "kamatis", label: "Kamatis (Tomato)" },
    { value: "pepino", label: "Pepino (Cucumber)" },
    { value: "kalabasa", label: "Kalabasa (Squash)" },
    { value: "patola", label: "Patola (Sponge Gourd)" },
    { value: "upo", label: "Upo (Bottle Gourd)" },

    // leafy vegetables
    { value: "pechay", label: "Pechay (Bok Choy)" },
    { value: "kangkong", label: "Kangkong (Water Spinach)" },
    { value: "mustasa", label: "Mustasa (Mustard Greens)" },
    { value: "malunggay", label: "Malunggay (Moringa)" },

    // condiment / spice crops
    { value: "luya", label: "Luya (Ginger)" },
    { value: "sibuyas", label: "Sibuyas (Onion)" },
    { value: "bawang", label: "Bawang (Garlic)" },
    { value: "sili", label: "Sili (Chili)" },

    // cash / beverage crops
    { value: "kape", label: "Kape (Coffee)" },

    // Catch-all
    { value: "iba-pa", label: "Iba pa (Others)" },
];
