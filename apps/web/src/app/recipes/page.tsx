'use client';

import { useEffect, useState, useCallback } from 'react';
import { ChefHat, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, UNITS } from '@/lib/api';

export default function RecipesPage() {
  const { activeHousehold } = useAuth();
  const [recipes, setRecipes] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [lists, setLists] = useState<any[]>([]);
  const [selectedListId, setSelectedListId] = useState('');
  const [missingMap, setMissingMap] = useState<Record<string, any[]>>({});
  const [feedback, setFeedback] = useState('');

  // New recipe form
  const [name, setName] = useState('');
  const [servings, setServings] = useState('2');
  const [ingItemId, setIngItemId] = useState('');
  const [ingQty, setIngQty] = useState('1');
  const [ingUnit, setIngUnit] = useState('PIECE');
  const [ingredients, setIngredients] = useState<any[]>([]);

  const load = useCallback(async () => {
    if (!activeHousehold) return;
    const [rec, inv, gl] = await Promise.all([
      apiFetch(`/households/${activeHousehold.id}/recipes`),
      apiFetch(`/households/${activeHousehold.id}/inventory`),
      apiFetch(`/households/${activeHousehold.id}/grocery-lists`),
    ]);
    setRecipes(rec);
    setItems(inv);
    setLists(gl);
    if (gl.length > 0 && !selectedListId) setSelectedListId(gl[0].id);
  }, [activeHousehold, selectedListId]);

  useEffect(() => {
    load();
  }, [load]);

  const addIngredientRow = () => {
    if (!ingItemId) return;
    const found = items.find((i) => i.id === ingItemId);
    setIngredients([
      ...ingredients,
      { itemId: ingItemId, name: found?.name, quantity: Number(ingQty), unit: ingUnit },
    ]);
    setIngItemId('');
    setIngQty('1');
  };

  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold || ingredients.length === 0) return;
    await apiFetch(`/households/${activeHousehold.id}/recipes`, {
      method: 'POST',
      body: JSON.stringify({
        name,
        servings: Number(servings),
        ingredients: ingredients.map(({ itemId, quantity, unit }) => ({ itemId, quantity, unit })),
      }),
    });
    setName('');
    setIngredients([]);
    setFeedback('Recipe created');
    setTimeout(() => setFeedback(''), 2500);
    await load();
  };

  const checkMissing = async (recipeId: string) => {
    if (!activeHousehold) return;
    const res = await apiFetch(`/households/${activeHousehold.id}/recipes/${recipeId}/missing`);
    setMissingMap((prev) => ({ ...prev, [recipeId]: res }));
  };

  const addMissingToList = async (recipeId: string) => {
    if (!activeHousehold || !selectedListId) return;
    const res = await apiFetch(
      `/households/${activeHousehold.id}/recipes/${recipeId}/add-to-list/${selectedListId}`,
      { method: 'POST' },
    );
    setFeedback(`Added ${res.addedCount} missing ingredient(s) to grocery list`);
    setTimeout(() => setFeedback(''), 3000);
  };

  const deleteRecipe = async (recipeId: string) => {
    if (!activeHousehold) return;
    await apiFetch(`/households/${activeHousehold.id}/recipes/${recipeId}`, { method: 'DELETE' });
    await load();
  };

  return (
    <AppShell title="Recipes">
      <div className="space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}

        {/* Create Recipe */}
        <form onSubmit={handleCreateRecipe} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900">Create Recipe</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Recipe name"
              className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              placeholder="Servings"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={ingItemId}
              onChange={(e) => {
                setIngItemId(e.target.value);
                const found = items.find((i) => i.id === e.target.value);
                if (found) setIngUnit(found.defaultUnit);
              }}
              className="flex-1 min-w-[180px] rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select ingredient...</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={ingQty}
              onChange={(e) => setIngQty(e.target.value)}
              className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={ingUnit}
              onChange={(e) => setIngUnit(e.target.value)}
              className="w-28 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addIngredientRow}
              className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200"
            >
              + Add Ingredient
            </button>
          </div>

          {ingredients.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {ingredients.map((ing, idx) => (
                <span key={idx} className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-medium">
                  {ing.name}: {ing.quantity} {ing.unit}
                </span>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={ingredients.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40"
          >
            <Plus className="w-4 h-4" /> Save Recipe
          </button>
        </form>

        {/* Target List Selector */}
        {lists.length > 0 && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600 font-medium">Target Grocery List:</span>
            <select
              value={selectedListId}
              onChange={(e) => setSelectedListId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Recipe Cards */}
        <div className="grid md:grid-cols-2 gap-4">
          {recipes.map((recipe) => (
            <div key={recipe.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <ChefHat className="w-4 h-4 text-emerald-600" /> {recipe.name}
                  </h3>
                  <div className="text-xs text-slate-500">Servings: {recipe.servings}</div>
                </div>
                <button onClick={() => deleteRecipe(recipe.id)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1 text-xs text-slate-700">
                {recipe.ingredients?.map((ing: any) => (
                  <div key={ing.id}>
                    • {ing.item?.name || ing.customName}: {ing.quantity} {ing.unit}
                  </div>
                ))}
              </div>

              {missingMap[recipe.id] && (
                <div className="p-3 rounded-xl bg-slate-50 space-y-1 text-xs">
                  <div className="font-semibold text-slate-700 mb-1">Pantry Check:</div>
                  {missingMap[recipe.id].map((m: any) => (
                    <div key={m.ingredientId} className="flex justify-between">
                      <span>{m.name}</span>
                      <span className={m.missingQuantity > 0 ? 'text-amber-700 font-semibold' : 'text-emerald-700'}>
                        {m.missingQuantity > 0 ? `Missing ${m.missingQuantity} ${m.unit}` : 'In stock ✓'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => checkMissing(recipe.id)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Check Pantry
                </button>
                <button
                  onClick={() => addMissingToList(recipe.id)}
                  disabled={!selectedListId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Add Missing to List
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
