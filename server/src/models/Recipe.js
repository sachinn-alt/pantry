import mongoose from 'mongoose';
import { normalizeIngredientName } from '../utils/pantryHelpers.js';

export const CUISINE_STYLES = [
  'Indian',
  'Italian',
  'Mexican',
  'East Asian',
  'Thai',
  'Mediterranean',
  'Middle Eastern',
  'American',
  'French',
  'Fusion',
];

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
      minlength: [2, 'Ingredient name must be at least 2 characters'],
      maxlength: [80, 'Ingredient name must not exceed 80 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Ingredient quantity is required'],
      min: [0.1, 'Ingredient quantity must be greater than zero'],
    },
    unit: {
      type: String,
      trim: true,
      maxlength: [20, 'Unit must not exceed 20 characters'],
      default: 'pcs',
    },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Recipe title is required'],
      trim: true,
      minlength: [3, 'Recipe title must be at least 3 characters'],
      maxlength: [120, 'Recipe title must not exceed 120 characters'],
    },
    cuisine: {
      type: String,
      enum: {
        values: CUISINE_STYLES,
        message: 'Cuisine "{VALUE}" is not supported',
      },
      required: [true, 'Cuisine style is required'],
      default: 'Fusion',
    },
    prepMinutes: {
      type: Number,
      min: [1, 'Prep time must be at least 1 minute'],
      max: [480, 'Prep time must not exceed 480 minutes'],
      default: 20,
    },
    servings: {
      type: Number,
      min: [1, 'Servings must be at least 1'],
      max: [20, 'Servings must not exceed 20'],
      default: 2,
    },
    ingredients: {
      type: [ingredientSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length >= 1 && value.length <= 20,
        message: 'Recipe must include between 1 and 20 ingredients',
      },
    },
    instructions: {
      type: [
        {
          type: String,
          trim: true,
          minlength: [3, 'Each step must be at least 3 characters'],
          maxlength: [300, 'Each step must not exceed 300 characters'],
        },
      ],
      validate: {
        validator: (value) => Array.isArray(value) && value.length >= 1 && value.length <= 15,
        message: 'Recipe must include between 1 and 15 steps',
      },
    },
    timesCooked: {
      type: Number,
      min: 0,
      default: 0,
    },
    imageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ImageAsset',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

recipeSchema.pre('validate', function syncIngredientKeys(next) {
  if (Array.isArray(this.ingredients)) {
    this.ingredients.forEach((ing) => {
      if (ing.name) {
        ing.normalizedName = normalizeIngredientName(ing.name);
      }
    });
  }
  next();
});

recipeSchema.index({ cuisine: 1, title: 1 });

export const Recipe = mongoose.model('Recipe', recipeSchema);
