document.getElementById("category").addEventListener("change", function () {
    const customField = document.getElementById("customCategory");
    customField.style.display = this.value === "Custom" ? "block" : "none";
});

function addRecipe() {
    const name = document.getElementById("recipeName").value.trim();
    const ingredients = document.getElementById("ingredients").value.trim();
    const instructions = document.getElementById("instructions").value.trim();
    const category = document.getElementById("category").value;
    const customCategory = document
        .getElementById("customCategory")
        .value.trim();
    const finalCategory = category === "Custom" ? customCategory : category;

    if (!name || !ingredients || !instructions || !finalCategory) {
        alert("Please fill out all fields.");
        return;
    }

    const recipe = {
        name,
        ingredients,
        instructions,
        category: finalCategory,
    };

    const storedRecipes = JSON.parse(localStorage.getItem("recipes") || "[]");
    storedRecipes.unshift(recipe);
    localStorage.setItem("recipes", JSON.stringify(storedRecipes));

    renderRecipes();

    document.getElementById("recipeName").value = "";
    document.getElementById("ingredients").value = "";
    document.getElementById("instructions").value = "";
    document.getElementById("customCategory").value = "";
    document.getElementById("category").value = "Dessert";
    document.getElementById("customCategory").style.display = "none";
}

function showInstructionsPopup(instructions) {
    const modal = document.createElement("div");
    modal.id = "instructionsModal";
    modal.innerHTML = `
        <div class="modal-content">
          <h3>Instructions</h3>
          <div style="margin-bottom:18px; font-size:15px; color:#333; white-space:pre-line;">${escapeHtml(
              instructions
          )}</div>
          <button class="modal-close" onclick="hideInstructionsPopup()">Close</button>
        </div>
      `;
    document.body.appendChild(modal);
}

function hideInstructionsPopup() {
    const modal = document.getElementById("instructionsModal");
    if (modal) modal.remove();
}

function escapeHtml(text) {
    return text.replace(/[&<>'"]/g, function (c) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            "'": "&#39;",
            '"': "&quot;",
        }[c];
    });
}

function renderRecipes(recipesToRender = null) {
    const recipeList = document.getElementById("recipeList");
    recipeList.innerHTML = "";
    const recipes =
        recipesToRender || JSON.parse(localStorage.getItem("recipes") || "[]");

    if (recipes.length === 0) {
        recipeList.innerHTML = "<p>No recipes found. Add some recipes .</p>";
        return;
    }

    recipes.forEach((recipe, index) => {
        const { name, ingredients, instructions, category } = recipe;
        const recipeDiv = document.createElement("div");
        recipeDiv.className = "recipe";
        recipeDiv.innerHTML = `
          <h3>${escapeHtml(name)}</h3>
          <p><strong>Category:</strong> ${escapeHtml(category)}</p>
          <p><strong>Ingredients:</strong><br> ${escapeHtml(
              ingredients
          ).replace(/, /g, "<br>")}</p>
          <button class="show-instructions-btn">Show Instructions</button>
          <div class="recipe-actions">
            <button class="action-btn edit-btn" onclick="editRecipe(${index})">Edit</button>
            <button class="action-btn delete-btn" onclick="deleteRecipe(${index})">Delete</button>
          </div>
        `;

        // Add event listener to the button after it's created
        const showInstructionsBtn = recipeDiv.querySelector(
            ".show-instructions-btn"
        );
        showInstructionsBtn.addEventListener("click", () => {
            showInstructionsPopup(instructions);
        });

        recipeList.appendChild(recipeDiv);
    });
}

function searchRecipes() {
    const searchTerm = document
        .getElementById("searchInput")
        .value.toLowerCase();
    const recipes = JSON.parse(localStorage.getItem("recipes") || "[]");
    const filtered = recipes.filter(
        (recipe) =>
            recipe.name.toLowerCase().includes(searchTerm) ||
            recipe.ingredients.toLowerCase().includes(searchTerm) ||
            recipe.category.toLowerCase().includes(searchTerm)
    );

    if (searchTerm) {
        document.getElementById("recipeList").innerHTML =
            "<p>Searching recipes...</p>";
        fetch(
            `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(
                searchTerm
            )}`
        )
            .then((res) => res.json())
            .then((data) => {
                let apiRecipes = [];
                if (data.meals) {
                    apiRecipes = data.meals.map((meal) => ({
                        name: meal.strMeal,
                        ingredients: Array.from(
                            { length: 20 },
                            (_, i) => meal[`strIngredient${i + 1}`]
                        )
                            .filter(Boolean)
                            .join(", "),
                        instructions: meal.strInstructions,
                        category: meal.strCategory || "Uncategorized",
                    }));
                }
                const allResults = [...apiRecipes, ...filtered];
                renderRecipes(allResults.length > 0 ? allResults : []);
            })
            .catch(() => {
                renderRecipes(filtered);
            });
    } else {
        renderRecipes(filtered);
    }
}

function filterByCategory(category) {
    const recipes = JSON.parse(localStorage.getItem("recipes") || "[]");
    const filtered = recipes.filter((recipe) => recipe.category === category);
    renderRecipes(filtered);
}

function deleteRecipe(index) {
    const recipes = JSON.parse(localStorage.getItem("recipes") || "[]");
    recipes.splice(index, 1);
    localStorage.setItem("recipes", JSON.stringify(recipes));
    renderRecipes();
}

function editRecipe(index) {
    const recipes = JSON.parse(localStorage.getItem("recipes") || "[]");
    const recipe = recipes[index];

    document.getElementById("recipeName").value = recipe.name;
    document.getElementById("ingredients").value = recipe.ingredients;
    document.getElementById("instructions").value = recipe.instructions;

    const isCustomCategory = !["Dessert", "Main Course", "Appetizer"].includes(
        recipe.category
    );
    document.getElementById("category").value = isCustomCategory
        ? "Custom"
        : recipe.category;

    if (isCustomCategory) {
        document.getElementById("customCategory").value = recipe.category;
        document.getElementById("customCategory").style.display = "block";
    } else {
        document.getElementById("customCategory").style.display = "none";
    }

    deleteRecipe(index);
}

async function fetchAndStoreAPIRecipes() {
    try {
        document.getElementById("recipeList").innerHTML =
            "<p>Loading recipes...</p>";
        const res = await fetch(
            "https://www.themealdb.com/api/json/v1/1/search.php?f=a"
        );
        const data = await res.json();
        const apiRecipes = data.meals.map((meal) => ({
            name: meal.strMeal,
            ingredients: Array.from(
                { length: 20 },
                (_, i) => meal[`strIngredient${i + 1}`]
            )
                .filter(Boolean)
                .join(", "),
            instructions: meal.strInstructions,
            category: meal.strCategory || "Uncategorized",
        }));

        const stored = JSON.parse(localStorage.getItem("recipes") || "[]");
        localStorage.setItem(
            "recipes",
            JSON.stringify([...apiRecipes, ...stored])
        );
        renderRecipes();
    } catch (error) {
        document.getElementById("recipeList").innerHTML =
            "<p>Error loading recipes. Please try again later.</p>";
        console.error("Failed to fetch recipes from API", error);
    }
}

window.onload = function () {
    if (!localStorage.getItem("recipes")) {
        fetchAndStoreAPIRecipes();
    } else {
        renderRecipes();
    }
};
