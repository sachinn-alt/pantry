import mongoose from 'mongoose';
import { normalizeIngredientName } from '../utils/pantryHelpers.js';

export const ITEM_CATEGORIES = [
  'meat',
  'seafood',
  'spices',
  'herbs',
  'produce',
  'dairy',
  'grains',
  'condiments',
  'protein',
  'beverages',
  'snacks',
  'other',
];

export const STORAGE_LOCATIONS = ['fridge', 'freezer', 'pantry', 'counter'];

const pantryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [80, 'Item name must not exceed 80 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: {
        values: ITEM_CATEGORIES,
        message: 'Category "{VALUE}" is not supported',
      },
      default: 'other',
    },
    storage: {
      type: String,
      enum: {
        values: STORAGE_LOCATIONS,
        message: 'Storage location "{VALUE}" is not supported',
      },
      default: 'pantry',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      default: 1,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      minlength: [1, 'Unit is required'],
      maxlength: [20, 'Unit must not exceed 20 characters'],
      default: 'pcs',
    },
    minQuantity: {
      type: Number,
      min: [0, 'Minimum stock threshold cannot be negative'],
      default: 1,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    onShoppingList: {
      type: Boolean,
      default: false,
    },
    plannedBuyQty: {
      type: Number,
      min: [0, 'Planned buy quantity cannot be negative'],
      default: 1,
    },
    estimatedUnitPrice: {
      type: Number,
      min: [0, 'Estimated unit price cannot be negative'],
      default: 0,
    },
    imageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ImageAsset',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [240, 'Notes must not exceed 240 characters'],
    },
  },
  {
    timestamps: true,
  }
);

pantryItemSchema.pre('validate', function syncNormalizedName(next) {
  if (this.name) {
    this.normalizedName = normalizeIngredientName(this.name);
  }
  next();
});

pantryItemSchema.index({ normalizedName: 1 });
pantryItemSchema.index({ expiryDate: 1, onShoppingList: 1 });

export const PantryItem = mongoose.model('PantryItem', pantryItemSchema);
