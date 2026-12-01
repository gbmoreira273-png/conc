// ==========================================
// CONFIGURAÇÃO DO SUPABASE
// ==========================================

const SUPABASE_URL = "https://mvufcnnkqlzhxzfdopcb.supabase.co";
const SUPABASE_KEY = "sb_publishable_OAC0ngQBqhcRbyghTq5syw_A8dxWPhQ";

const { createClient } = supabase;

const db = createClient(SUPABASE_URL, SUPABASE_KEY);


// ==========================================
// ELEMENTOS HTML
// ==========================================

const form = document.getElementById("vehicle-form");
const vehicleList = document.getElementById("vehicle-list");
const searchInput = document.getElementById("search");

const vehicleId = document.getElementById("vehicle-id");
const marca = document.getElementById("marca");
const modelo = document.getElementById("modelo");
const ano = document.getElementById("ano");
const quilometragem = document.getElementById("quilometragem");
const preco = document.getElementById("preco");
const imagem = document.getElementById("imagem");

const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-button");
const formTitle = document.getElementById("form-title");
const vehicleCount = document.getElementById("vehicle-count");

let vehicles = [];


// ==========================================
// FORMATAR MOEDA
// ==========================================

function formatPrice(value) {
    return Number(value).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}


// ==========================================
// NOTIFICAÇÕES
// ==========================================

function notify(message) {
    alert(message);
}


// ==========================================
// READ - LISTAR VEÍCULOS
// ==========================================

async function loadVehicles() {

    vehicleList.innerHTML = "<p>Carregando veículos...</p>";

    const { data, error } = await db
        .from("veiculos")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        vehicleList.innerHTML =
            "<p>Erro ao carregar veículos.</p>";

        notify("Não foi possível carregar o estoque.");
        return;
    }

    vehicles = data || [];

    renderVehicles(vehicles);
}


// ==========================================
// RENDERIZAR VEÍCULOS
// ==========================================

function renderVehicles(list) {

    vehicleList.innerHTML = "";

    vehicleCount.textContent =
        `${list.length} veículo(s)`;

    if (list.length === 0) {
        vehicleList.innerHTML =
            "<p>Nenhum veículo encontrado.</p>";
        return;
    }

    list.forEach(vehicle => {

        const card = document.createElement("article");
        card.className = "vehicle-card";

        const img = document.createElement("img");

        img.alt = `${vehicle.marca} ${vehicle.modelo}`;
        img.src = vehicle.imagem || "";
        img.onerror = () => {
            img.onerror = null;
            img.src = "https://placehold.co/600x400?text=Sem+Imagem";
        };

        const info = document.createElement("div");
        info.className = "vehicle-info";

        const title = document.createElement("h3");
        title.textContent =
            `${vehicle.marca} ${vehicle.modelo}`;

        const year = document.createElement("p");
        year.textContent = `Ano: ${vehicle.ano}`;

        const km = document.createElement("p");
        km.textContent =
            `Quilometragem: ${Number(vehicle.quilometragem).toLocaleString("pt-BR")} km`;

        const price = document.createElement("p");
        price.className = "vehicle-price";
        price.textContent = formatPrice(vehicle.preco);

        const actions = document.createElement("div");
        actions.className = "vehicle-actions";

        const editButton = document.createElement("button");
        editButton.className = "btn-edit";
        editButton.textContent = "Editar";
        editButton.addEventListener("click", () => {
            editVehicle(vehicle);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "btn-delete";
        deleteButton.textContent = "Excluir";
        deleteButton.addEventListener("click", () => {
            deleteVehicle(vehicle.id);
        });

        actions.append(editButton, deleteButton);

        info.append(title, year, km, price, actions);

        card.append(img, info);

        vehicleList.appendChild(card);
    });
}


// ==========================================
// CREATE / UPDATE - SALVAR VEÍCULO
// ==========================================

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const vehicle = {

        marca: marca.value.trim(),
        modelo: modelo.value.trim(),
        ano: Number(ano.value),
        quilometragem: Number(quilometragem.value),
        preco: Number(preco.value),
        imagem: imagem.value.trim() || null

    };

    // Validação dos campos
    if (
        !vehicle.marca ||
        !vehicle.modelo ||
        !Number.isInteger(vehicle.ano) ||
        vehicle.ano < 1900 ||
        vehicle.ano > 2100 ||
        !Number.isInteger(vehicle.quilometragem) ||
        vehicle.quilometragem < 0 ||
        !Number.isFinite(vehicle.preco) ||
        vehicle.preco < 60000 ||
        vehicle.preco > 100000
    ) {
        notify("Preencha os dados corretamente. O preço deve estar entre R$ 60.000 e R$ 100.000.");
        return;
    }

    // Validar URL da imagem
    if (vehicle.imagem) {
        try {
            const imageURL = new URL(vehicle.imagem);

            if (!["http:", "https:"].includes(imageURL.protocol)) {
                throw new Error("URL inválida");
            }

        } catch {
            notify("Informe uma URL de imagem válida.");
            return;
        }
    }

    saveButton.disabled = true;
    saveButton.textContent = "Salvando...";

    let result;

    // UPDATE
    if (vehicleId.value) {

        result = await db
            .from("veiculos")
            .update(vehicle)
            .eq("id", vehicleId.value)
            .select();

    } else {

        // CREATE
        result = await db
            .from("veiculos")
            .insert([vehicle])
            .select();

    }

    saveButton.disabled = false;

    if (result.error) {

        console.error(result.error);

        notify("Erro ao salvar veículo.");

        saveButton.textContent =
            vehicleId.value ? "Salvar Alterações" : "Cadastrar Veículo";

        return;
    }

    notify(
        vehicleId.value
            ? "Veículo atualizado com sucesso!"
            : "Veículo cadastrado com sucesso!"
    );

    resetForm();

    await loadVehicles();

});


// ==========================================
// PREPARAR EDIÇÃO
// ==========================================

function editVehicle(vehicle) {

    vehicleId.value = vehicle.id;

    marca.value = vehicle.marca;
    modelo.value = vehicle.modelo;
    ano.value = vehicle.ano;
    quilometragem.value = vehicle.quilometragem;
    preco.value = vehicle.preco;
    imagem.value = vehicle.imagem || "";

    formTitle.textContent = "Editar Veículo";

    saveButton.textContent = "Salvar Alterações";

    cancelButton.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// ==========================================
// DELETE - EXCLUIR VEÍCULO
// ==========================================

async function deleteVehicle(id) {

    const confirmation = confirm(
        "Tem certeza que deseja excluir este veículo?"
    );

    if (!confirmation) return;

    const { error } = await db
        .from("veiculos")
        .delete()
        .eq("id", id)
        .select();

    if (error) {

        console.error(error);

        notify("Erro ao excluir veículo.");

        return;
    }

    notify("Veículo excluído com sucesso!");

    await loadVehicles();

}


// ==========================================
// CANCELAR EDIÇÃO / LIMPAR FORMULÁRIO
// ==========================================

function resetForm() {

    form.reset();

    vehicleId.value = "";

    formTitle.textContent = "Cadastrar Veículo";

    saveButton.textContent = "Cadastrar Veículo";

    saveButton.disabled = false;

    cancelButton.classList.add("hidden");

}

cancelButton.addEventListener("click", resetForm);


// ==========================================
// BUSCA DE VEÍCULOS
// ==========================================

searchInput.addEventListener("input", () => {

    const search = searchInput.value
        .trim()
        .toLowerCase();

    const filteredVehicles = vehicles.filter(vehicle => {

        return (
            vehicle.marca.toLowerCase().includes(search) ||
            vehicle.modelo.toLowerCase().includes(search)
        );

    });

    renderVehicles(filteredVehicles);

});


// ==========================================
// INICIALIZAÇÃO
// ==========================================

loadVehicles();
