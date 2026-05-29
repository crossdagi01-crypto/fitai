import { PrismaClient, CuisineType, MealType, DietaryRestriction } from '@prisma/client';

const prisma = new PrismaClient();

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');
}

const recipesToSeed = [
  {
    name: 'Authentic Shiro Wat',
    description: 'A rich, flavorful, and velvety traditional Ethiopian chickpea stew. Fasting-friendly, packed with plant-based protein, and served warm with spongy injera.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.VEGAN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.HALAL],
    servings: 4,
    calories: 240,
    proteinG: 12.0,
    carbsG: 32.0,
    fatG: 8.0,
    fiberG: 10.0,
    sugarG: 2.0,
    sodiumMg: 420.0,
    prepTimeMin: 10,
    cookTimeMin: 25,
    totalTimeMin: 35,
    difficulty: 'easy',
    ingredients: [
      { name: 'Shiro powder (ground spiced chickpeas)', amount: 1, unit: 'cup', notes: 'Traditionally blended with herbs and spices' },
      { name: 'Red onion', amount: 2, unit: 'large', notes: 'Finely minced' },
      { name: 'Berbere spice blend', amount: 2, unit: 'tbsp', notes: 'Adjust for desired heat level' },
      { name: 'Vegetable oil', amount: 4, unit: 'tbsp', notes: 'Or olive oil' },
      { name: 'Garlic', amount: 4, unit: 'cloves', notes: 'Minced' },
      { name: 'Ginger', amount: 1, unit: 'tsp', notes: 'Grated' },
      { name: 'Water', amount: 3, unit: 'cups', notes: 'Warm' },
      { name: 'Roma tomatoes', amount: 2, unit: 'medium', notes: 'Pureed or finely chopped' },
      { name: 'Green chili (Senafitch)', amount: 1, unit: 'whole', notes: 'Sliced for garnish' }
    ],
    instructions: [
      'In a dry clay pot (Shedla) or heavy-bottomed pot, dry-cook the minced onions on medium-low heat for about 5 minutes until soft and slightly browned, stirring constantly to prevent sticking.',
      'Add the vegetable oil and Berbere spice. Stir thoroughly and cook for another 5 minutes to bloom the spices.',
      'Stir in the pureed tomatoes, garlic, and ginger. Simmer for 5-7 minutes until the liquid reduces and the aroma is rich.',
      'Slowly whisk in the warm water. Bring the mixture to a gentle boil.',
      'Gradually rain the Shiro powder into the boiling liquid while whisking vigorously to avoid any lumps.',
      'Reduce the heat to low. Let it simmer uncovered for 10-15 minutes, stirring occasionally, until it thickens to a smooth, velvety consistency.',
      'Garnish with the green chili and serve hot directly on top of a fresh sheet of injera.'
    ],
    tips: [
      'Stir constantly when dry-roasting onions to get that authentic deep caramelized base.',
      'If Shiro gets too thick, add a splash of hot water. It should flow like smooth cake batter.'
    ],
    notes: 'A staple of the Orthodox fasting days (Tsom). Teff injera is highly recommended for gluten-free diets.',
    dataSource: 'ethiopian-recipes',
    keywords: ['shiro', 'chickpea', 'stew', 'fasting', 'vegan', 'spicy', 'injera'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Ye’misir Wat (Spicy Red Lentils)',
    description: 'A comforting, hearty, and highly nutritious red lentil stew slow-cooked with aromatic Berbere spice and fresh garlic/ginger.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.VEGAN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.HALAL],
    servings: 4,
    calories: 220,
    proteinG: 13.0,
    carbsG: 35.0,
    fatG: 4.0,
    fiberG: 8.0,
    sugarG: 1.5,
    sodiumMg: 380.0,
    prepTimeMin: 10,
    cookTimeMin: 30,
    totalTimeMin: 40,
    difficulty: 'easy',
    ingredients: [
      { name: 'Red lentils', amount: 1.5, unit: 'cups', notes: 'Rinsed well' },
      { name: 'Red onion', amount: 2, unit: 'large', notes: 'Finely chopped' },
      { name: 'Berbere spice blend', amount: 2.5, unit: 'tbsp', notes: 'Rich spicy red chili blend' },
      { name: 'Vegetable oil', amount: 3, unit: 'tbsp', notes: 'For sautéing' },
      { name: 'Garlic', amount: 5, unit: 'cloves', notes: 'Minced' },
      { name: 'Ginger', amount: 1.5, unit: 'tsp', notes: 'Freshly minced' },
      { name: 'Water or vegetable broth', amount: 4, unit: 'cups', notes: 'Hot' },
      { name: 'Salt', amount: 1, unit: 'tsp', notes: 'To taste' }
    ],
    instructions: [
      'In a large pot, dry-cook the finely chopped red onions over medium heat for 6-8 minutes until soft and sweet.',
      'Add the oil and Berbere. Sauté for another 5 minutes, allowing the chili flavor to develop.',
      'Mix in the garlic and ginger, cooking for 2 minutes until fragrant.',
      'Add the rinsed red lentils and hot water or vegetable broth. Stir well and bring to a boil.',
      'Lower the heat to a gentle simmer, cover the pot, and cook for 20-25 minutes until the lentils are tender and soft.',
      'Season with salt to taste and stir gently. Simmer uncovered for 5 minutes more to thicken.',
      'Serve warm alongside injera or brown rice with a side of collard greens.'
    ],
    tips: [
      'Rinse lentils multiple times under cold water until the water runs clear to reduce cooking foam.',
      'Pair this dish with a Vitamin C source like tomato salad or lemon to maximize plant iron absorption.'
    ],
    notes: 'An iron-rich staple rich in dietary fibers and folate.',
    dataSource: 'ethiopian-recipes',
    keywords: ['misir', 'lentils', 'stew', 'iron-rich', 'fasting', 'vegan'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Traditional Doro Wat (Chicken Stew)',
    description: 'The celebrated national dish of Ethiopia. A festive, slow-simmered, richly spiced chicken stew cooked with lots of red onions, Berbere, spiced butter, and hard-boiled eggs.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.DINNER],
    dietaryTags: [DietaryRestriction.HIGH_PROTEIN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.HALAL],
    servings: 6,
    calories: 380,
    proteinG: 32.0,
    carbsG: 12.0,
    fatG: 22.0,
    fiberG: 3.5,
    sugarG: 3.0,
    sodiumMg: 650.0,
    prepTimeMin: 30,
    cookTimeMin: 60,
    totalTimeMin: 90,
    difficulty: 'hard',
    ingredients: [
      { name: 'Chicken drumsticks and thighs', amount: 1.5, unit: 'kg', notes: 'Skinless, cleaned and washed in lemon juice' },
      { name: 'Red onion', amount: 1.5, unit: 'kg', notes: 'Pureed or very finely chopped' },
      { name: 'Niter Kibbeh (spiced clarified butter)', amount: 4, unit: 'tbsp', notes: 'For rich authentic flavor' },
      { name: 'Berbere spice blend', amount: 4, unit: 'tbsp', notes: 'Adjust to heat preference' },
      { name: 'Eggs', amount: 6, unit: 'whole', notes: 'Hard-boiled, shelled, and lightly pierced' },
      { name: 'Garlic', amount: 6, unit: 'cloves', notes: 'Minced' },
      { name: 'Ginger', amount: 1, unit: 'tbsp', notes: 'Freshly grated' },
      { name: 'Mekelesha spice blend', amount: 1, unit: 'tsp', notes: 'Ethiopian finishing spice' },
      { name: 'Water', amount: 2, unit: 'cups', notes: 'Hot' },
      { name: 'Lemon juice', amount: 3, unit: 'tbsp', notes: 'For soaking and washing chicken' }
    ],
    instructions: [
      'In a large, heavy pot, simmer the finely pureed red onions without oil or water on low heat for about 20-30 minutes, stirring occasionally, until all water evaporates and onions turn sweet and dark.',
      'Add Niter Kibbeh spiced butter and Berbere. Sauté on low for 10-15 minutes, stirring continuously to prevent burning.',
      'Stir in the minced garlic, ginger, and half a cup of hot water. Let it cook for another 5 minutes.',
      'Add the washed chicken pieces and stir to coat them well in the spice mixture. Pour in the remaining hot water, cover, and simmer for 30 minutes until the chicken is tender.',
      'Add the hard-boiled eggs (pierced with a fork so they absorb the savory sauce) and gently stir.',
      'Sprinkle Mekelesha finishing spice over the stew. Simmer uncovered for 10 minutes until the oil floats to the top.',
      'Serve warm on injera with fresh cottage cheese (Ayib) to cool the palate.'
    ],
    tips: [
      'Do not rush the onion reduction; the foundation of a masterpiece Doro Wat is perfectly caramelized onion paste.',
      'Piercing the eggs allows the savory spiced gravy to penetrate all the way to the yolk.'
    ],
    notes: 'Usually prepared for holiday feasts, weddings, and family gatherings.',
    dataSource: 'ethiopian-recipes',
    keywords: ['doro', 'chicken', 'stew', 'eggs', 'spiced-butter', 'festive'],
    allergens: ['eggs'],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Sautéed Beef Tibs',
    description: 'Tender beef cubes sautéed on high heat with sweet red onions, garlic, fresh rosemary, and green chilies. A lean, protein-packed quick Ethiopian classic.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.HIGH_PROTEIN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.LOW_CARB, DietaryRestriction.DAIRY_FREE, DietaryRestriction.HALAL],
    servings: 3,
    calories: 320,
    proteinG: 28.0,
    carbsG: 8.0,
    fatG: 20.0,
    fiberG: 2.0,
    sugarG: 1.0,
    sodiumMg: 450.0,
    prepTimeMin: 10,
    cookTimeMin: 15,
    totalTimeMin: 25,
    difficulty: 'medium',
    ingredients: [
      { name: 'Beef sirloin or ribeye', amount: 500, unit: 'g', notes: 'Cut into bite-sized cubes' },
      { name: 'Red onion', amount: 1, unit: 'large', notes: 'Slivered or sliced' },
      { name: 'Garlic', amount: 4, unit: 'cloves', notes: 'Slivered' },
      { name: 'Green chilies', amount: 2, unit: 'whole', notes: 'Sliced lengthwise' },
      { name: 'Fresh rosemary', amount: 2, unit: 'sprigs', notes: 'Leaves stripped' },
      { name: 'Vegetable oil', amount: 2, unit: 'tbsp', notes: 'For high heat pan-searing' },
      { name: 'Salt & Black pepper', amount: 1, unit: 'tsp', notes: 'To taste' },
      { name: 'Awaze paste', amount: 1, unit: 'tbsp', notes: 'Optional spiced dipping sauce' }
    ],
    instructions: [
      'Pat the beef cubes completely dry with paper towels to ensure a beautiful deep brown sear.',
      'Heat the oil in a wide skillet or wok over extremely high heat until shimmering.',
      'Add the beef cubes in a single layer and sear without moving for 2-3 minutes to lock in the juices. Flip and brown the other side.',
      'Toss in the sliced red onions, garlic, and fresh rosemary leaves. Stir-fry rapidly for 4-5 minutes.',
      'Add the green chilies, salt, and freshly cracked black pepper. Cook for 2 more minutes until onions are soft but still have a bit of crunch.',
      'Serve sizzling hot alongside injera, sliced avocado, or warm rice.'
    ],
    tips: [
      'Keep the pan hot! Steam-cooking beef instead of searing it will make it tough and dry.',
      'Serve with a side of Awaze (a blend of Berbere, honey wine, and oil) for dipping.'
    ],
    notes: 'An outstanding meal choice for athletic performance and muscle building.',
    dataSource: 'ethiopian-recipes',
    keywords: ['tibs', 'beef', 'sauté', 'high-protein', 'rosemary', 'seared'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Ye’abesha Gomen (Spiced Collard Greens)',
    description: 'Nutrient-dense collard greens steamed to perfection with fresh garlic, ginger, and a touch of local vegetable oil.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.LUNCH, MealType.DINNER, MealType.SNACK],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.VEGAN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.LOW_CARB, DietaryRestriction.LOW_FAT],
    servings: 4,
    calories: 80,
    proteinG: 3.0,
    carbsG: 10.0,
    fatG: 4.0,
    fiberG: 4.0,
    sugarG: 0.5,
    sodiumMg: 180.0,
    prepTimeMin: 10,
    cookTimeMin: 15,
    totalTimeMin: 25,
    difficulty: 'easy',
    ingredients: [
      { name: 'Collard greens or kale', amount: 500, unit: 'g', notes: 'Ribs removed, finely shredded' },
      { name: 'Red onion', amount: 1, unit: 'medium', notes: 'Finely chopped' },
      { name: 'Garlic', amount: 4, unit: 'cloves', notes: 'Minced' },
      { name: 'Ginger', amount: 1, unit: 'tsp', notes: 'Freshly grated' },
      { name: 'Vegetable oil', amount: 1.5, unit: 'tbsp', notes: 'Or olive oil' },
      { name: 'Water', amount: 0.25, unit: 'cup', notes: 'To help steam' },
      { name: 'Salt', amount: 0.5, unit: 'tsp', notes: 'To taste' }
    ],
    instructions: [
      'Thoroughly wash the collard green leaves, stack them, slice off the thick center ribs, and roll them tightly into a cigar shape. Shred them into very thin ribbons.',
      'Sauté the chopped red onions in oil in a large skillet over medium heat for 4 minutes.',
      'Add the garlic, ginger, and salt, stirring for another minute.',
      'Toss in the shredded collard greens and mix thoroughly to coat in the onion and spice mixture.',
      'Pour in a quarter cup of water, cover immediately, and let the greens steam on medium-low heat for 10-12 minutes until tender but still vibrant green.',
      'Remove the lid, sauté for 2 minutes to evaporate any excess water, and adjust salt to taste.',
      'Serve warm as a side dish or main fasting item on injera.'
    ],
    tips: [
      'Slicing the greens into thin ribbons ensures they cook rapidly and evenly while retaining their brilliant color.',
      'Add a squeeze of fresh lemon juice just before serving to brighten up the flavor profile.'
    ],
    notes: 'An excellent plant-based source of Iron, Vitamin K, and Calcium.',
    dataSource: 'ethiopian-recipes',
    keywords: ['gomen', 'greens', 'collard', 'steamed', 'fasting', 'kale', 'iron'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Chechebsa (Kita Firfir)',
    description: 'A popular and comforting Ethiopian breakfast made of torn warm griddle flatbread tossed with rich spiced clarified butter and berbere.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.BREAKFAST],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.HIGH_PROTEIN],
    servings: 2,
    calories: 450,
    proteinG: 10.0,
    carbsG: 55.0,
    fatG: 22.0,
    fiberG: 6.0,
    sugarG: 2.0,
    sodiumMg: 350.0,
    prepTimeMin: 15,
    cookTimeMin: 15,
    totalTimeMin: 30,
    difficulty: 'medium',
    ingredients: [
      { name: 'Wheat flour or barley flour', amount: 1.5, unit: 'cups', notes: 'Whole wheat is preferred' },
      { name: 'Water', amount: 0.75, unit: 'cup', notes: 'To make flatbread batter' },
      { name: 'Niter Kibbeh (Ethiopian spiced butter)', amount: 4, unit: 'tbsp', notes: 'Melted' },
      { name: 'Berbere spice blend', amount: 1, unit: 'tbsp', notes: 'Rich red spice' },
      { name: 'Honey', amount: 1, unit: 'tbsp', notes: 'Optional sweet finish' },
      { name: 'Yogurt or Ayib', amount: 4, unit: 'tbsp', notes: 'Served on the side' },
      { name: 'Salt', amount: 0.5, unit: 'tsp', notes: 'To season dough' }
    ],
    instructions: [
      'In a mixing bowl, combine the flour, salt, and water. Whisk until it forms a smooth, pourable pancake-like batter.',
      'Heat a lightly greased non-stick skillet over medium-high heat. Pour the batter and spread it into a large flatbread (Kita).',
      'Cook for 3-4 minutes until bubbles form, flip, and cook the other side for 2 minutes until cooked through. Let it cool slightly.',
      'Once cool enough to handle, shred the Kita by hand into small, bite-sized pieces.',
      'In a clean pan, gently heat the Niter Kibbeh spiced clarified butter and Berbere on low heat for 2 minutes.',
      'Toss the torn bread pieces into the warm spiced butter mixture. Mix and press gently with a wooden spoon for 3-4 minutes until the flatbread pieces absorb all the flavored butter.',
      'Transfer to a plate, drizzle with honey if desired, and serve warm with a side of plain yogurt or fresh cottage cheese.'
    ],
    tips: [
      'Tearing the flatbread by hand rather than cutting it creates rough edges that absorb the spiced butter much better.',
      'Using whole wheat flour increases the complex carbohydrate and dietary fiber content.'
    ],
    notes: 'A traditional energy-packed breakfast popular among athletes and long-distance runners.',
    dataSource: 'ethiopian-recipes',
    keywords: ['chechebsa', 'kita', 'breakfast', 'butter', 'honey', 'yogurt'],
    allergens: ['dairy', 'gluten'],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Kinche (Cracked Wheat Porridge)',
    description: 'A simple, healthy, and highly satisfying Ethiopian cracked wheat dish cooked with spiced oil or clarified butter.',
    cuisine: [CuisineType.ETHIOPIAN, CuisineType.AFRICAN],
    mealType: [MealType.BREAKFAST, MealType.SNACK],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.HIGH_PROTEIN],
    servings: 3,
    calories: 280,
    proteinG: 9.0,
    carbsG: 48.0,
    fatG: 8.0,
    fiberG: 7.0,
    sugarG: 0.5,
    sodiumMg: 210.0,
    prepTimeMin: 5,
    cookTimeMin: 20,
    totalTimeMin: 25,
    difficulty: 'easy',
    ingredients: [
      { name: 'Cracked wheat (Bulgur)', amount: 1, unit: 'cup', notes: 'Rinsed' },
      { name: 'Water or milk', amount: 2.5, unit: 'cups', notes: 'For boiling' },
      { name: 'Niter Kibbeh or olive oil', amount: 2, unit: 'tbsp', notes: 'Spiced butter is traditional' },
      { name: 'Red onion', amount: 0.5, unit: 'medium', notes: 'Finely minced (optional)' },
      { name: 'Salt', amount: 0.5, unit: 'tsp', notes: 'To taste' }
    ],
    instructions: [
      'If using onions, sauté them in oil or spiced butter in a medium pot over medium heat for 3 minutes.',
      'Add the cracked wheat and stir for 2 minutes to lightly toast the grains.',
      'Pour in the water or milk and add the salt. Bring to a boil.',
      'Reduce heat to low, cover the pot, and simmer for 15-20 minutes until the wheat grains are fluffy and tender and the liquid is absorbed.',
      'Drizzle with another tablespoon of spiced clarified butter, fluff with a fork, and serve hot.'
    ],
    tips: [
      'Toasting the cracked wheat in butter before boiling develops an amazing nutty flavor.',
      'Replace water with milk for a creamier, higher-protein breakfast.'
    ],
    notes: 'An outstanding source of slow-digesting complex carbohydrates.',
    dataSource: 'ethiopian-recipes',
    keywords: ['kinche', 'bulgur', 'wheat', 'porridge', 'breakfast', 'fluffy'],
    allergens: ['gluten'],
    seasonality: ['year-round'],
    isVerified: true,
    countryOrigin: 'Ethiopia'
  },
  {
    name: 'Protein-Packed Banana Oatmeal',
    description: 'A creamy, high-fiber, and delicious international breakfast bowl topped with fresh banana slices, natural honey, and crunchy peanuts.',
    cuisine: [CuisineType.INTERNATIONAL, CuisineType.AMERICAN],
    mealType: [MealType.BREAKFAST],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.HIGH_PROTEIN],
    servings: 1,
    calories: 380,
    proteinG: 14.0,
    carbsG: 62.0,
    fatG: 9.0,
    fiberG: 9.0,
    sugarG: 12.0,
    sodiumMg: 120.0,
    prepTimeMin: 5,
    cookTimeMin: 5,
    totalTimeMin: 10,
    difficulty: 'easy',
    ingredients: [
      { name: 'Rolled oats', amount: 0.5, unit: 'cup', notes: 'High-quality oats' },
      { name: 'Milk (whole or skim)', amount: 1, unit: 'cup', notes: 'Can use plant milk' },
      { name: 'Banana', amount: 1, unit: 'whole', notes: 'Half mashed into oats, half sliced for topping' },
      { name: 'Peanut butter or whole peanuts', amount: 1.5, unit: 'tbsp', notes: 'Unsalted' },
      { name: 'Honey', amount: 1, unit: 'tsp', notes: 'For natural sweetness' },
      { name: 'Cinnamon powder', amount: 0.25, unit: 'tsp', notes: 'Optional spice' }
    ],
    instructions: [
      'In a small saucepan, combine the rolled oats, milk, and the mashed half of the banana.',
      'Cook over medium-low heat, stirring constantly, for 5 minutes until the oats are thick and creamy.',
      'Pour the cooked oatmeal into a serving bowl.',
      'Arrange sliced bananas and a dollop of peanut butter on top.',
      'Drizzle with honey and sprinkle with ground cinnamon and crushed peanuts.'
    ],
    tips: [
      'Mashing half a banana directly into the cooking oats sweetens the base naturally without needing refined sugars.',
      'Whisk in a scoop of whey protein powder post-cook for an even greater protein boost.'
    ],
    notes: 'A versatile oatmeal breakfast that can be prepped in less than 10 minutes.',
    dataSource: 'recipes-db',
    keywords: ['oats', 'oatmeal', 'banana', 'peanut-butter', 'honey', 'breakfast'],
    allergens: ['dairy', 'peanuts'],
    seasonality: ['year-round'],
    isVerified: true
  },
  {
    name: 'Quinoa Avocado Salad',
    description: 'A crisp, colorful, and refreshing Mediterranean-style salad featuring fluffy quinoa, rich ripe avocados, cherry tomatoes, and cucumber in a simple lemon-olive oil dressing.',
    cuisine: [CuisineType.MEDITERRANEAN, CuisineType.INTERNATIONAL],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.VEGAN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.LOW_CARB],
    servings: 2,
    calories: 340,
    proteinG: 9.0,
    carbsG: 28.0,
    fatG: 22.0,
    fiberG: 8.5,
    sugarG: 3.0,
    sodiumMg: 150.0,
    prepTimeMin: 15,
    cookTimeMin: 15,
    totalTimeMin: 30,
    difficulty: 'easy',
    ingredients: [
      { name: 'Quinoa', amount: 0.5, unit: 'cup', notes: 'Dry weight, cooked to fluffy consistency' },
      { name: 'Avocado', amount: 1, unit: 'large', notes: 'Pitted and cubed' },
      { name: 'Cucumber', amount: 1, unit: 'medium', notes: 'Diced' },
      { name: 'Cherry tomatoes', amount: 1, unit: 'cup', notes: 'Halved' },
      { name: 'Extra virgin olive oil', amount: 2, unit: 'tbsp', notes: 'Premium cold pressed' },
      { name: 'Lemon juice', amount: 2, unit: 'tbsp', notes: 'Freshly squeezed' },
      { name: 'Fresh parsley', amount: 0.25, unit: 'cup', notes: 'Finely chopped' },
      { name: 'Salt & Black pepper', amount: 0.5, unit: 'tsp', notes: 'To season' }
    ],
    instructions: [
      'Rinse the quinoa thoroughly and cook in 1 cup of boiling water for 15 minutes. Remove from heat and let it cool completely.',
      'In a large mixing bowl, combine the cooled quinoa, diced cucumber, halved cherry tomatoes, and cubed avocado.',
      'Drizzle with olive oil and fresh lemon juice.',
      'Add the chopped parsley, salt, and freshly ground black pepper.',
      'Toss gently to combine, being careful not to mash the avocados.',
      'Chill in the refrigerator for 10 minutes before serving.'
    ],
    tips: [
      'Rinsing quinoa before cooking removes saponin, a natural compound that makes it taste bitter.',
      'Add toasted sunflower seeds or walnuts to give the salad a delightful crunchy texture.'
    ],
    notes: 'A perfect complex-carb and healthy-fat combination suitable for weight loss and cardiovascular health.',
    dataSource: 'recipes-db',
    keywords: ['quinoa', 'avocado', 'salad', 'fresh', 'cucumber', 'lemon', 'healthy-fats'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true
  },
  {
    name: 'Lean Grilled Chicken & Sweet Potato',
    description: 'Seared chicken breast marinated in herbs, served with roasted sweet potato wedges and steamed garlic spinach. The ultimate high-protein bodybuilding meal prep.',
    cuisine: [CuisineType.AMERICAN, CuisineType.INTERNATIONAL],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.HIGH_PROTEIN, DietaryRestriction.LOW_FAT, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.HALAL],
    servings: 2,
    calories: 450,
    proteinG: 42.0,
    carbsG: 38.0,
    fatG: 12.0,
    fiberG: 6.5,
    sugarG: 6.0,
    sodiumMg: 410.0,
    prepTimeMin: 15,
    cookTimeMin: 25,
    totalTimeMin: 40,
    difficulty: 'medium',
    ingredients: [
      { name: 'Chicken breast', amount: 400, unit: 'g', notes: 'Boneless, skinless, pounded even' },
      { name: 'Sweet potato', amount: 300, unit: 'g', notes: 'Cut into wedges' },
      { name: 'Fresh spinach', amount: 4, unit: 'cups', notes: 'Washed' },
      { name: 'Olive oil', amount: 1.5, unit: 'tbsp', notes: 'Divided use' },
      { name: 'Garlic powder, Paprika, Oregano', amount: 1, unit: 'tsp', notes: 'For chicken marinade' },
      { name: 'Garlic', amount: 2, unit: 'cloves', notes: 'Minced, for spinach' },
      { name: 'Salt & Pepper', amount: 1, unit: 'tsp', notes: 'To season' }
    ],
    instructions: [
      'Preheat oven to 200°C (400°F). Toss sweet potato wedges with half a tablespoon of olive oil, salt, and black pepper. Roast on a baking sheet for 20-25 minutes until golden and crispy.',
      'Season chicken breasts generously with garlic powder, paprika, dried oregano, salt, pepper, and half a tablespoon of olive oil.',
      'Heat a grill pan or heavy skillet over medium-high heat. Grill the chicken breasts for 6-7 minutes per side until the internal temperature reaches 75°C (165°F). Set aside to rest.',
      'In a clean skillet, heat the remaining half tablespoon of olive oil and sauté minced garlic for 1 minute.',
      'Add the fresh spinach leaves and cook for 2-3 minutes until wilted. Season lightly with salt.',
      'Slice the rested chicken breast and serve immediately alongside warm roasted sweet potato wedges and steamed garlic spinach.'
    ],
    tips: [
      'Pounding chicken breasts to an even thickness before cooking ensures they grill evenly and do not dry out.',
      'Sweet potatoes are rich in beta-carotene and have a much lower glycemic index than regular white potatoes.'
    ],
    notes: 'The industry-standard gold meal for lean muscle building and fat loss.',
    dataSource: 'recipes-db',
    keywords: ['chicken', 'breast', 'sweet-potato', 'spinach', 'meal-prep', 'bodybuilding'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true
  },
  {
    name: 'Pan-Seared Salmon & Asparagus',
    description: 'Crispy skin pan-seared salmon fillet loaded with heart-healthy omega-3 fats, served with charred asparagus spears and fresh lemon wedges.',
    cuisine: [CuisineType.INTERNATIONAL, CuisineType.MEDITERRANEAN],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.HIGH_PROTEIN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.LOW_CARB, DietaryRestriction.KETO],
    servings: 2,
    calories: 420,
    proteinG: 34.0,
    carbsG: 6.0,
    fatG: 28.0,
    fiberG: 3.0,
    sugarG: 1.0,
    sodiumMg: 290.0,
    prepTimeMin: 10,
    cookTimeMin: 12,
    totalTimeMin: 22,
    difficulty: 'medium',
    ingredients: [
      { name: 'Salmon fillet', amount: 350, unit: 'g', notes: 'Two fillets, skin-on' },
      { name: 'Asparagus', amount: 1, unit: 'bunch', notes: 'Tough woody ends trimmed' },
      { name: 'Olive oil', amount: 1, unit: 'tbsp', notes: 'For searing' },
      { name: 'Lemon juice', amount: 1, unit: 'whole', notes: 'Halved for grilling and juicing' },
      { name: 'Garlic', amount: 2, unit: 'cloves', notes: 'Minced' },
      { name: 'Salt & Pepper', amount: 0.5, unit: 'tsp', notes: 'To taste' }
    ],
    instructions: [
      'Pat the salmon fillets dry and season both sides with salt and black pepper.',
      'Heat oil in a heavy-bottomed skillet over medium-high heat. Place salmon fillets skin-side down and press gently with a spatula for 10 seconds.',
      'Cook for 4-5 minutes until the skin is crispy and the flesh turns opaque halfway up the side.',
      'Carefully flip the fillets and sear the other side for 2-3 minutes. Remove from pan and let rest.',
      'In the same skillet, toss in the trimmed asparagus spears and minced garlic. Sauté in the residual salmon oils for 3-4 minutes until tender-crisp.',
      'Squeeze fresh lemon juice over the asparagus and serve hot alongside seared salmon fillets.'
    ],
    tips: [
      'Keep the salmon skin on while cooking to act as a barrier against intense direct heat, preventing the delicate meat from drying out.',
      'Asparagus matches perfectly with fish and provides rich prebiotic fibers for healthy digestion.'
    ],
    notes: 'An outstanding keto and low-carb meal rich in healthy essential fatty acids (Omega-3).',
    dataSource: 'recipes-db',
    keywords: ['salmon', 'fish', 'omega-3', 'asparagus', 'keto', 'low-carb', 'healthy-fat'],
    allergens: ['fish'],
    seasonality: ['year-round'],
    isVerified: true
  },
  {
    name: 'Greek Yogurt Berry Parfait',
    description: 'A layered, probiotic-packed protein treat made of thick Greek yogurt, natural mixed berries, local honey, and high-fiber rolled oats.',
    cuisine: [CuisineType.MEDITERRANEAN, CuisineType.INTERNATIONAL],
    mealType: [MealType.BREAKFAST, MealType.SNACK],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.HIGH_PROTEIN],
    servings: 1,
    calories: 260,
    proteinG: 18.0,
    carbsG: 32.0,
    fatG: 6.0,
    fiberG: 4.5,
    sugarG: 14.0,
    sodiumMg: 95.0,
    prepTimeMin: 5,
    cookTimeMin: 0,
    totalTimeMin: 5,
    difficulty: 'easy',
    ingredients: [
      { name: 'Plain Greek yogurt', amount: 1, unit: 'cup', notes: 'Thick, unsweetened' },
      { name: 'Mixed berries (strawberries, blueberries)', amount: 0.5, unit: 'cup', notes: 'Fresh or thawed' },
      { name: 'Rolled oats or granola', amount: 3, unit: 'tbsp', notes: 'For crunchy texture' },
      { name: 'Honey', amount: 1, unit: 'tsp', notes: 'To sweeten naturally' },
      { name: 'Chia seeds', amount: 1, unit: 'tsp', notes: 'For omega-3 boost' }
    ],
    instructions: [
      'In a tall glass or bowl, spoon half a cup of the thick Greek yogurt.',
      'Add a layer of mixed berries, rolled oats, and a sprinkle of chia seeds.',
      'Add the remaining half cup of Greek yogurt on top.',
      'Layer with another helping of mixed berries and oats.',
      'Drizzle with honey just before serving.'
    ],
    tips: [
      'Choose unsweetened Greek yogurt to avoid hidden refined sugars; sweeten naturally with berries and honey.',
      'Prepare this in a mason jar the night before for an effortless grab-and-go morning breakfast.'
    ],
    notes: 'A perfect probiotic snack to aid gut biome and muscle recovery.',
    dataSource: 'recipes-db',
    keywords: ['yogurt', 'parfait', 'berries', 'honey', 'snack', 'probiotics'],
    allergens: ['dairy'],
    seasonality: ['year-round'],
    isVerified: true
  },
  {
    name: 'Mediterranean Red Lentil Curry',
    description: 'A globally inspired mild lentil curry cooked in coconut milk, spinach, turmeric, and fresh garlic. A quick, comforting vegan dinner.',
    cuisine: [CuisineType.MEDITERRANEAN, CuisineType.INTERNATIONAL, CuisineType.INDIAN],
    mealType: [MealType.LUNCH, MealType.DINNER],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.VEGAN, DietaryRestriction.GLUTEN_FREE, DietaryRestriction.DAIRY_FREE, DietaryRestriction.HALAL],
    servings: 4,
    calories: 260,
    proteinG: 12.0,
    carbsG: 38.0,
    fatG: 7.0,
    fiberG: 9.0,
    sugarG: 2.0,
    sodiumMg: 310.0,
    prepTimeMin: 10,
    cookTimeMin: 20,
    totalTimeMin: 30,
    difficulty: 'easy',
    ingredients: [
      { name: 'Red lentils', amount: 1.25, unit: 'cups', notes: 'Rinsed' },
      { name: 'Light coconut milk', amount: 1, unit: 'can', notes: '400ml' },
      { name: 'Vegetable broth', amount: 2, unit: 'cups', notes: 'Low sodium' },
      { name: 'Fresh spinach', amount: 2, unit: 'cups', notes: 'Chopped' },
      { name: 'Onion', amount: 1, unit: 'medium', notes: 'Diced' },
      { name: 'Garlic', amount: 3, unit: 'cloves', notes: 'Minced' },
      { name: 'Curry powder & Turmeric', amount: 1, unit: 'tbsp', notes: 'Spices' },
      { name: 'Olive oil', amount: 1, unit: 'tbsp', notes: 'For sautéing' }
    ],
    instructions: [
      'Heat olive oil in a large saucepan over medium heat. Sauté the diced onion for 4 minutes.',
      'Add minced garlic, curry powder, and turmeric. Stir constantly for 1 minute to toast the spices.',
      'Pour in the rinsed red lentils, coconut milk, and vegetable broth. Bring to a gentle boil.',
      'Reduce heat to low, cover, and cook for 15-18 minutes until lentils are fully soft.',
      'Stir in the chopped spinach leaves and cook for 2 minutes until wilted.',
      'Serve warm over a bed of fluffy brown rice or quinoa.'
    ],
    tips: [
      'Turmeric contains curcumin, which is a powerful natural anti-inflammatory agent.',
      'If the curry is too thick, simply stir in a splash of warm water or additional light coconut milk.'
    ],
    notes: 'A perfect mild vegan option suited for clients who dislike very spicy dishes.',
    dataSource: 'recipes-db',
    keywords: ['curry', 'lentils', 'coconut-milk', 'spinach', 'turmeric', 'vegan'],
    allergens: [],
    seasonality: ['year-round'],
    isVerified: true
  },
  {
    name: 'Scrambled Eggs with Spinach & Toast',
    description: 'Fluffy scrambled eggs prepared with fresh local spinach, served with two slices of whole wheat toast. Simple, quick, and highly nutritious.',
    cuisine: [CuisineType.AMERICAN, CuisineType.INTERNATIONAL],
    mealType: [MealType.BREAKFAST],
    dietaryTags: [DietaryRestriction.VEGETARIAN, DietaryRestriction.HIGH_PROTEIN, DietaryRestriction.LOW_CARB],
    servings: 1,
    calories: 310,
    proteinG: 18.0,
    carbsG: 24.0,
    fatG: 14.0,
    fiberG: 4.5,
    sugarG: 1.5,
    sodiumMg: 390.0,
    prepTimeMin: 5,
    cookTimeMin: 5,
    totalTimeMin: 10,
    difficulty: 'easy',
    ingredients: [
      { name: 'Eggs', amount: 2, unit: 'large', notes: 'Whisked with a pinch of salt' },
      { name: 'Fresh spinach', amount: 1.5, unit: 'cups', notes: 'Washed and chopped' },
      { name: 'Whole wheat bread', amount: 2, unit: 'slices', notes: 'Toasted' },
      { name: 'Butter or olive oil', amount: 1, unit: 'tsp', notes: 'For scrambling' },
      { name: 'Salt & Pepper', amount: 0.25, unit: 'tsp', notes: 'To season' }
    ],
    instructions: [
      'Melt butter or heat olive oil in a non-stick skillet over medium-low heat.',
      'Add the fresh spinach leaves and cook for 1-2 minutes until slightly wilted.',
      'Pour in the whisked eggs and scramble gently with a spatula, pulling the cooked curds from the outer edge to the center.',
      'Cook for 2-3 minutes until soft and fluffy. Season with freshly cracked black pepper.',
      'Serve alongside two hot slices of toasted whole wheat bread.'
    ],
    tips: [
      'Cook scrambled eggs on medium-low heat; high heat causes eggs to weep water and become rubbery.',
      'Top with sliced cherry tomatoes or a drizzle of hot sauce for additional flavor.'
    ],
    notes: 'An outstanding breakfast rich in high-quality bioavailable protein and essential choline.',
    dataSource: 'recipes-db',
    keywords: ['eggs', 'scramble', 'spinach', 'toast', 'breakfast', 'choline'],
    allergens: ['eggs', 'dairy', 'gluten'],
    seasonality: ['year-round'],
    isVerified: true
  }
];

async function main() {
  console.log('Starting recipe database seeding...');

  let successCount = 0;
  let skippedCount = 0;

  for (const recipe of recipesToSeed) {
    const slug = toSlug(recipe.name);
    
    // Check if recipe already exists to avoid duplication
    const existing = await prisma.recipe.findUnique({
      where: { slug }
    });

    if (existing) {
      console.log(`Skipping existing recipe: ${recipe.name} (${slug})`);
      skippedCount++;
      continue;
    }

    await prisma.recipe.create({
      data: {
        name: recipe.name,
        slug,
        description: recipe.description,
        cuisine: recipe.cuisine,
        mealType: recipe.mealType,
        dietaryTags: recipe.dietaryTags,
        servings: recipe.servings,
        calories: recipe.calories,
        proteinG: recipe.proteinG,
        carbsG: recipe.carbsG,
        fatG: recipe.fatG,
        fiberG: recipe.fiberG,
        sugarG: recipe.sugarG,
        sodiumMg: recipe.sodiumMg,
        prepTimeMin: recipe.prepTimeMin,
        cookTimeMin: recipe.cookTimeMin,
        totalTimeMin: recipe.totalTimeMin,
        difficulty: recipe.difficulty,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        tips: recipe.tips,
        notes: recipe.notes,
        dataSource: recipe.dataSource,
        keywords: recipe.keywords,
        allergens: recipe.allergens,
        seasonality: recipe.seasonality,
        isVerified: recipe.isVerified,
        countryOrigin: recipe.countryOrigin
      }
    });

    console.log(`Successfully seeded recipe: ${recipe.name}`);
    successCount++;
  }

  // Create a record in the DataImport log
  await prisma.dataImport.create({
    data: {
      source: 'custom-recipe-seeder',
      importType: 'recipes',
      status: 'COMPLETED',
      totalRecords: recipesToSeed.length,
      successCount,
      duplicateCount: skippedCount,
      failureCount: 0,
      startedAt: new Date(),
      completedAt: new Date()
    }
  });

  console.log(`\nSeeding completed! Success: ${successCount}, Skipped/Duplicates: ${skippedCount}`);
}

main()
  .catch((e) => {
    console.error('Error during recipe seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
