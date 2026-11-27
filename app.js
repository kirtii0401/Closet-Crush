
// ==========================================
// CLOSET CRUSH - COMPLETE APP.JS
// Photo Upload + Image URL + Remove Photo
// ==========================================

const $ = id => document.getElementById(id);

// ==========================================
// STORAGE
// ==========================================

const read = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem("cc_" + key)) ?? fallback;
    } catch {
        return fallback;
    }
};

let clothes = read("clothes", []);
let saved = read("saved", []);

let notices = read("notices", [{
    title: "Welcome to Closet Crush!",
    body: "Your personal styling space is ready. Add clothes to begin."
}]);

let look = null;
let user = read("user", null);
let recentLooks = new Set(read("recentLooks", []));

// Currently selected clothing photo
let uploadedImage = "";

// ==========================================
// SAVE DATA
// ==========================================

const save = () => {
    try {
        localStorage.setItem("cc_clothes", JSON.stringify(clothes));
        localStorage.setItem("cc_saved", JSON.stringify(saved));
        localStorage.setItem("cc_notices", JSON.stringify(notices));
        localStorage.setItem(
            "cc_recentLooks",
            JSON.stringify([...recentLooks])
        );

        render();
    } catch (error) {
        alert("Storage is full. Try using smaller clothing photos.");
        console.error(error);
    }
};

// ==========================================
// HELPERS
// ==========================================

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[char]));

const emoji = category => ({
    Tops: "👚",
    Bottoms: "👖",
    Dresses: "👗",
    Shoes: "👟",
    Accessories: "👜",
    Outerwear: "🧥"
}[category] || "🧺");

function notice(title, body) {
    notices.unshift({ title, body });
}

// ==========================================
// NAVIGATION
// ==========================================

function show(id) {
    document.querySelectorAll(".view").forEach(view => {
        view.classList.toggle("active", view.id === id);
    });

    document.querySelectorAll(".nav").forEach(button => {
        button.classList.toggle("active", button.dataset.view === id);
    });

    window.scrollTo(0, 0);
}

document.querySelectorAll("[data-view]").forEach(button => {
    button.onclick = () => show(button.dataset.view);
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.onclick = () => show(button.dataset.go);
});

// ==========================================
// LOGIN
// ==========================================

function enter() {
    if (!user) return;

    $("authScreen").classList.add("hidden");
    $("app").classList.remove("hidden");

    $("sideName").textContent = user.name;
    $("sideInitial").textContent = user.name[0].toUpperCase();
    $("topInitial").textContent = user.name[0].toUpperCase();

    render();
}

$("authForm").onsubmit = event => {
    event.preventDefault();

    user = {
        name: $("userName").value.trim(),
        email: $("userEmail").value.trim()
    };

    localStorage.setItem("cc_user", JSON.stringify(user));

    enter();
};

$("logout").onclick = () => {
    localStorage.removeItem("cc_user");

    user = null;

    $("app").classList.add("hidden");
    $("authScreen").classList.remove("hidden");
};

if (user) {
    enter();
} else {
    $("authScreen").classList.remove("hidden");
}

// ==========================================
// DATE
// ==========================================

$("today").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
});

// ==========================================
// IMAGE UPLOAD AND REMOVE SYSTEM
// ==========================================

function clearSelectedImage() {
    uploadedImage = "";

    $("imageFile").value = "";
    $("image").value = "";
    $("imagePreview").innerHTML = "";

    $("removeImage").classList.add("hidden");
}

function showImagePreview(src) {
    $("imagePreview").innerHTML = "";

    if (!src) {
        $("removeImage").classList.add("hidden");
        return;
    }

    const img = document.createElement("img");

    img.src = src;
    img.alt = "Clothing photo preview";

    img.style.width = "150px";
    img.style.height = "150px";
    img.style.objectFit = "cover";
    img.style.borderRadius = "12px";
    img.style.marginTop = "12px";

    img.onerror = () => {
        $("imagePreview").textContent = "Unable to load this image.";
    };

    $("imagePreview").appendChild(img);
    $("removeImage").classList.remove("hidden");
}

// Compress uploaded photos to reduce storage usage
function compressImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onerror = () => {
            reject(new Error("Could not read the selected photo."));
        };

        reader.onload = event => {
            const img = new Image();

            img.onerror = () => {
                reject(new Error("Invalid image file."));
            };

            img.onload = () => {
                const canvas = document.createElement("canvas");
                const maxSize = 700;

                const scale = Math.min(
                    1,
                    maxSize / Math.max(img.width, img.height)
                );

                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);

                const context = canvas.getContext("2d");
                context.drawImage(
                    img,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(canvas.toDataURL("image/jpeg", 0.75));
            };

            img.src = event.target.result;
        };

        reader.readAsDataURL(file);
    });
}

// UPLOAD FROM DEVICE
$("imageFile").onchange = async event => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please choose an image file.");
        clearSelectedImage();
        return;
    }

    if (file.size > 8 * 1024 * 1024) {
        alert("Please choose an image smaller than 8 MB.");
        clearSelectedImage();
        return;
    }

    try {
        $("imagePreview").textContent = "Processing image...";

        uploadedImage = await compressImage(file);

        // Clear URL when a device image is selected
        $("image").value = "";

        showImagePreview(uploadedImage);
    } catch (error) {
        clearSelectedImage();
        alert(error.message);
    }
};

// IMAGE URL PREVIEW
$("image").oninput = () => {
    uploadedImage = "";
    $("imageFile").value = "";

    const url = $("image").value.trim();

    if (url) {
        showImagePreview(url);
    } else {
        $("imagePreview").innerHTML = "";
        $("removeImage").classList.add("hidden");
    }
};

// REMOVE SELECTED PHOTO
$("removeImage").onclick = clearSelectedImage;

// ==========================================
// WARDROBE RENDERING
// ==========================================

function render() {
    $("total").textContent = clothes.length;

    $("tops").textContent = clothes.filter(
        item => item.category === "Tops"
    ).length;

    $("bottoms").textContent = clothes.filter(
        item => item.category === "Bottoms"
    ).length;

    $("savedTotal").textContent = saved.length;

    const q = $("search").value.toLowerCase();
    const category = $("filter").value;

    const filtered = clothes.filter(item =>
        (category === "All categories" || item.category === category) &&
        (item.name + " " + item.color).toLowerCase().includes(q)
    );

    $("clothesGrid").innerHTML = filtered.map(item => `
        <article class="clothing-card">
            <div class="clothing-image">
                ${item.image
                    ? `<img
                        src="${esc(item.image)}"
                        alt="${esc(item.name)}"
                        onerror="this.style.display='none'"
                    >`
                    : emoji(item.category)
                }
            </div>

            <div class="clothing-info">
                <button class="delete" data-del="${item.id}">
                    ×
                </button>

                <b>${esc(item.name)}</b>

                <small>
                    ${esc(item.category)} · ${esc(item.color)}
                    ${item.size ? " · " + esc(item.size) : ""}
                </small>
            </div>
        </article>
    `).join("");

    $("wardrobeEmpty").style.display =
        clothes.length ? "none" : "block";

    if (clothes.length && !filtered.length) {
        $("clothesGrid").innerHTML =
            '<p class="muted">No matching clothes found.</p>';
    }

    // DELETE CLOTHING
    document.querySelectorAll("[data-del]").forEach(button => {
        button.onclick = () => {
            const id = Number(button.dataset.del);

            clothes = clothes.filter(item => item.id !== id);

            recentLooks.clear();

            notice(
                "Wardrobe updated",
                "A clothing item was removed."
            );

            save();
        };
    });

    // ======================================
    // SAVED OUTFITS
    // ======================================

    $("savedGrid").innerHTML = saved.map((savedLook, index) => `
        <article class="saved-card">
            <button class="delete" data-unsave="${index}">
                Remove ×
            </button>

            <p class="eyebrow">SAVED LOOK</p>

            <h3>${esc(savedLook.title)}</h3>

            ${savedLook.items.map(item => `
                <div class="saved-piece">
                    ${item.image
                        ? `<img
                            src="${esc(item.image)}"
                            alt="${esc(item.name)}"
                            style="width:75px;height:75px;object-fit:cover;border-radius:10px;"
                        >`
                        : `<span>${emoji(item.category)}</span>`
                    }

                    <span>${esc(item.name)}</span>
                </div>
            `).join("")}

            <p class="muted">
                ${esc(savedLook.occasion)} · ${esc(savedLook.style)}
            </p>
        </article>
    `).join("");

    $("savedEmpty").style.display =
        saved.length ? "none" : "block";

    document.querySelectorAll("[data-unsave]").forEach(button => {
        button.onclick = () => {
            saved.splice(Number(button.dataset.unsave), 1);
            save();
        };
    });

    // ======================================
    // NOTIFICATIONS
    // ======================================

    $("noticeList").innerHTML = notices.map(item => `
        <div class="notice">
            <span>✧</span>

            <div>
                <b>${esc(item.title)}</b>
                <p>${esc(item.body)}</p>
            </div>
        </div>
    `).join("");
}

// ==========================================
// ADD CLOTHING MODAL
// ==========================================

function openModal() {
    $("modal").classList.add("open");
    $("itemName").focus();
}

function closeModal() {
    $("modal").classList.remove("open");

    $("clothingForm").reset();

    clearSelectedImage();
}

$("addOpen").onclick = openModal;
$("firstAdd").onclick = openModal;
$("closeModal").onclick = closeModal;

$("modal").onclick = event => {
    if (event.target === $("modal")) {
        closeModal();
    }
};

// ==========================================
// SAVE NEW CLOTHING
// ==========================================

$("clothingForm").onsubmit = event => {
    event.preventDefault();

    const name = $("itemName").value.trim();

    if (!name) return;

    const image = uploadedImage || $("image").value.trim();

    clothes.unshift({
        id: Date.now(),
        name,
        category: $("category").value,
        color: $("color").value.trim(),
        size: $("size").value.trim(),
        image
    });

    recentLooks.clear();

    notice(
        "New wardrobe item added",
        name + " is now in your digital wardrobe."
    );

    closeModal();
    save();

    show("wardrobe");
};

// ==========================================
// SEARCH AND FILTER
// ==========================================

$("search").oninput = render;
$("filter").onchange = render;

// ==========================================
// OUTFIT GENERATOR
// ==========================================

function generate() {
    if (!clothes.length) {
        $("lookResult").innerHTML = `
            <div class="empty">
                <div>▧</div>

                <h3>Your wardrobe is empty</h3>

                <p>
                    Add clothing items before creating outfit suggestions.
                </p>

                <button class="btn" id="addFromSuggest">
                    Add clothes
                </button>
            </div>
        `;

        $("addFromSuggest").onclick = () => {
            show("wardrobe");
            openModal();
        };

        return;
    }

    const pick = array =>
        array[Math.floor(Math.random() * array.length)];

    const tops = clothes.filter(item => item.category === "Tops");
    const bottoms = clothes.filter(item => item.category === "Bottoms");
    const dresses = clothes.filter(item => item.category === "Dresses");
    const shoes = clothes.filter(item => item.category === "Shoes");

    const accessories = clothes.filter(
        item => item.category === "Accessories"
    );

    const outerwear = clothes.filter(
        item => item.category === "Outerwear"
    );

    // Create base outfits
    let bases = [];

    dresses.forEach(dress => bases.push([dress]));

    tops.forEach(top => {
        bottoms.forEach(bottom => {
            bases.push([top, bottom]);
        });
    });

    // Fallback for incomplete wardrobe
    if (!bases.length) {
        clothes.forEach(item => {
            if (
                !["Shoes", "Accessories", "Outerwear"].includes(item.category)
            ) {
                bases.push([item]);
            }
        });
    }

    if (!bases.length) {
        bases = clothes.map(item => [item]);
    }

    // Build combinations
    const combinations = [];
    const seen = new Set();

    bases.forEach(base => {
        const shoeOptions = [null, ...shoes];
        const accessoryOptions = [null, ...accessories];
        const outerOptions = [null, ...outerwear];

        shoeOptions.forEach(shoe => {
            accessoryOptions.forEach(accessory => {
                outerOptions.forEach(outer => {
                    const items = [...base];

                    if (shoe) items.push(shoe);
                    if (accessory) items.push(accessory);
                    if (outer) items.push(outer);

                    const signature = items
                        .map(item => item.id)
                        .sort((a, b) => a - b)
                        .join("-");

                    if (!seen.has(signature)) {
                        seen.add(signature);

                        combinations.push({
                            items,
                            signature
                        });
                    }
                });
            });
        });
    });

    // Avoid recent repeats
    let available = combinations.filter(
        combination => !recentLooks.has(combination.signature)
    );

    if (!available.length) {
        recentLooks.clear();
        available = [...combinations];
    }

    const selected = pick(available);

    recentLooks.add(selected.signature);

    localStorage.setItem(
        "cc_recentLooks",
        JSON.stringify([...recentLooks])
    );

    // Preferences
    const occasion = $("occasion").value;
    const style = $("style").value;
    const weather = $("weather").value;

    const items = selected.items;

    look = {
        title: style + " " + occasion + " look",
        occasion,
        style,
        weather,
        items
    };

    // Display generated outfit
    $("lookResult").innerHTML = `
        <article class="look">
            <div>
                <p class="eyebrow">YOUR GENERATED LOOK</p>

                <h2>${esc(look.title)}</h2>

                <p class="muted">
                    A ${esc(style.toLowerCase())} combination
                    for ${esc(occasion.toLowerCase())},
                    created from items in your wardrobe.
                </p>

                <p class="muted">
                    Weather preference: ${esc(weather)}
                </p>

                <p class="muted">
                    Outfit ${recentLooks.size}
                    of ${combinations.length} possible combinations
                </p>

                <div class="actions">
                    <button class="btn" id="saveLook">
                        ♡ Save this look
                    </button>

                    <button class="secondary" id="again">
                        ↻ Try another
                    </button>
                </div>
            </div>

            <div class="look-pieces">
                ${items.map(item => `
                    <div class="piece">
                        ${item.image
                            ? `<img
                                src="${esc(item.image)}"
                                alt="${esc(item.name)}"
                                style="width:100%;height:130px;object-fit:cover;border-radius:12px;"
                                onerror="this.style.display='none'"
                            >`
                            : `<span>${emoji(item.category)}</span>`
                        }

                        <b>${esc(item.name)}</b>

                        <small>
                            ${esc(item.category)} · ${esc(item.color)}
                        </small>
                    </div>
                `).join("")}
            </div>
        </article>
    `;

    // SAVE OUTFIT
    $("saveLook").onclick = () => {
        saved.unshift({
            ...look,
            id: Date.now()
        });

        notice(
            "Outfit saved",
            "Your " + look.title + " was added to Saved Outfits."
        );

        save();

        $("saveLook").textContent = "✓ Saved";
        $("saveLook").disabled = true;
    };

    // TRY ANOTHER OUTFIT
    $("again").onclick = generate;
}

// ==========================================
// GENERATE BUTTONS
// ==========================================

// Main Create My Look button
$("generate").addEventListener("click", event => {
    event.preventDefault();
    generate();
});

// Support other button IDs if they exist in your HTML
["createMyLook", "createMyOutfit"].forEach(id => {
    const button = $(id);

    if (button) {
        button.addEventListener("click", event => {
            event.preventDefault();
            generate();
        });
    }
});

// ==========================================
// INITIALIZE APP
// ==========================================

render();
