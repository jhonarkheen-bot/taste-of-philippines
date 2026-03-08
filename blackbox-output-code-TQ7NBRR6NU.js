// ============================================
// TASTE OF THE PHILIPPINES - JAVASCRIPT
// ============================================

// --- 1. FIREBASE CONFIGURATION ---
// TODO: Replace with YOUR Firebase Project Config from console.firebase.google.com
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "SENDER_ID",
    appId: "APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// ============================================
// 2. AUTHENTICATION LOGIC
// ============================================

let isLoginMode = true;
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authLink = document.querySelector('#auth-form a');

// Toggle between Login and Signup
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    
    if (isLoginMode) {
        authTitle.textContent = "Welcome Back";
        authSubmitBtn.textContent = "Login";
        authLink.textContent = "Sign Up";
    } else {
        authTitle.textContent = "Create Account";
        authSubmitBtn.textContent = "Sign Up";
        authLink.textContent = "Login";
    }
}

// Handle Authentication Form
authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (isLoginMode) {
        // Login
        auth.signInWithEmailAndPassword(email, password)
            .then(() => {
                closeLoginModal();
                alert('Login successful!');
            })
            .catch(error => {
                alert('Error: ' + error.message);
            });
    } else {
        // Signup
        auth.createUserWithEmailAndPassword(email, password)
            .then(() => {
                closeLoginModal();
                alert('Account created successfully!');
            })
            .catch(error => {
                alert('Error: ' + error.message);
            });
    }
});

// Auth State Observer
auth.onAuthStateChanged((user) => {
    const authBtn = document.getElementById('auth-btn');
    const userDisplay = document.getElementById('user-display');
    const usernameSpan = document.getElementById('username');
    const submitBtn = document.getElementById('submit-btn');

    if (user) {
        // User is logged in
        authBtn.style.display = 'none';
        userDisplay.style.display = 'block';
        usernameSpan.textContent = user.email.split('@')[0];
        submitBtn.style.display = 'block';
        loadCommunityRecipes();
    } else {
        // User is logged out
        authBtn.style.display = 'block';
        userDisplay.style.display = 'none';
        submitBtn.style.display = 'none';
    }
});

// Logout Function
function logout() {
    auth.signOut().then(() => {
        alert('Logged out successfully!');
    });
}

// ============================================
// 3. MODAL FUNCTIONS
// ============================================

function openLoginModal() {
    document.getElementById('login-modal').style.display = 'block';
}

function closeLoginModal() {
    document.getElementById('login-modal').style.display = 'none';
}

function openSubmitModal() {
    document.getElementById('submit-modal').style.display = 'block';
}

function closeSubmitModal() {
    document.getElementById('submit-modal').style.display = 'none';
}

function openRecipeModal(recipe) {
    document.getElementById('recipe-modal').style.display = 'block';
    displayRecipeDetail(recipe);
}

function closeRecipeModal() {
    document.getElementById('recipe-modal').style.display = 'none';
}

function openCommentsModal(recipeId) {
    document.getElementById('comments-modal').style.display = 'block';
    loadComments(recipeId);
}

function closeCommentsModal() {
    document.getElementById('comments-modal').style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// ============================================
// 4. RECIPE SUBMISSION
// ============================================

const recipeForm = document.getElementById('recipe-form');

recipeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (!auth.currentUser) {
        alert('Please login first to submit a recipe!');
        closeSubmitModal();
        openLoginModal();
        return;
    }

    const recipe = {
        name: document.getElementById('r-name').value,
        category: document.getElementById('r-category').value,
        description: document.getElementById('r-desc').value,
        instructions: document.getElementById('r-instructions').value,
        image: document.getElementById('r-image').value || 'https://via.placeholder.com/600x400?text=No+Image',
        author: auth.currentUser.email,
        authorName: auth.currentUser.email.split('@')[0],
        likes: 0,
        comments: [],
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };

    db.collection('recipes').add(recipe)
        .then(() => {
            alert('Recipe submitted successfully!');
            closeSubmitModal();
            recipeForm.reset();
            loadCommunityRecipes();
        })
        .catch(error => {
            alert('Error submitting recipe: ' + error.message);
        });
});

// ============================================
// 5. LOAD COMMUNITY RECIPES
// ============================================

function loadCommunityRecipes() {
    const grid = document.getElementById('community-grid');
    grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;">Loading recipes...</p>';

    db.collection('recipes')
        .orderBy('timestamp', 'desc')
        .get()
        .then((snapshot) => {
            grid.innerHTML = '';
            
            if (snapshot.empty) {
                grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;">No community recipes yet. Be the first to submit one!</p>';
                return;
            }

            snapshot.forEach((doc) => {
                const r = doc.data();
                const recipeId = doc.id;
                
                const card = `
                    <div class="recipe-card">
                        <img src="${r.image}" alt="${r.name}" onerror="this.src='https://via.placeholder.com/600x400?text=No+Image'">
                        <div class="card-content">
                            <h3>${r.name}</h3>
                            <p><small><i class="fas fa-tag"></i> ${r.category}</small></p>
                            <p>${r.description}</p>
                            <div class="card-actions">
                                <button class="view-btn" onclick="openRecipeModal('${recipeId}')">View Recipe</button>
                                <button class="view-btn" style="background:var(--primary);margin-top:10px;" onclick="openCommentsModal('${recipeId}')">
                                    <i class="fas fa-comment"></i> Comments
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                grid.innerHTML += card;
            });
        })
        .catch(error => {
            grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;">Error loading recipes: ' + error.message + '</p>';
        });
}

// ============================================
// 6. DISPLAY RECIPE DETAIL
// ============================================

function displayRecipeDetail(recipeId) {
    db.collection('recipes').doc(recipeId).get().then((doc) => {
        if (doc.exists) {
            const r = doc.data();
            const detail = document.getElementById('recipe-detail');
            
            detail.innerHTML = `
                <img src="${r.image}" alt="${r.name}" style="width:100%;height:300px;object-fit:cover;border-radius:10px;margin-bottom:20px;" onerror="this.src='https://via.placeholder.com/600x400?text=No+Image'">
                <h2 style="color:var(--primary);margin-bottom:10px;">${r.name}</h2>
                <p><strong>Category:</strong> ${r.category}</p>
                <p><strong>Author:</strong> ${r.authorName}</p>
                <p><strong>Description:</strong> ${r.description}</p>
                <hr style="margin:20px 0;border:none;border-top:1px solid #ddd;">
                <h3 style="color:var(--dark);margin-bottom:10px;">📝 Cooking Instructions</h3>
                <p style="white-space:pre-wrap;">${r.instructions}</p>
                <div style="margin-top:20px;">
                    <button class="cta-btn" onclick="openCommentsModal('${recipeId}')">
                        <i class="fas fa-comment"></i> Leave a Comment
                    </button>
                </div>
            `;
        } else {
            document.getElementById('recipe-detail').innerHTML = '<p>Recipe not found!</p>';
        }
    }).catch(error => {
        document.getElementById('recipe-detail').innerHTML = '<p>Error loading recipe: ' + error.message + '</p>';
    });
}

// ============================================
// 7. COMMENTS SYSTEM
// ============================================

function loadComments(recipeId) {
    const commentsList = document.getElementById('comments-list');
    commentsList.innerHTML = '