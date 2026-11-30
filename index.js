require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { createClient } = require("@supabase/supabase-js");

const app = express();

// Permite receber dados no formato JSON.
app.use(express.json());

// Configuração do CORS.
const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {

        if (
            !origin ||
            allowedOrigins.length === 0 ||
            allowedOrigins.includes(origin)
        ) {
            return callback(null, true);
        }

        return callback(
            new Error("Origem não autorizada pelo CORS.")
        );
    }
}));

// Dados de conexão com o Supabase.
const supabaseUrl = process.env.SUPABASE_URL;

const supabaseKey = process.env.SUPABASE_ANON_KEY;

// Cria a conexão com o banco.
const supabase = supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// Verifica se o banco está configurado.
app.use((req, res, next) => {

    if (!supabase) {
        return res.status(500).json({
            error: "Banco de dados não configurado."
        });
    }

    next();
});

// ======================================
// READ - VISUALIZAR TAREFAS
// ======================================

app.get("/api/tasks", async (req, res) => {

    const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", {
            ascending: false
        });

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    res.json(data);
});

// ======================================
// CREATE - CADASTRAR TAREFA
// ======================================

app.post("/api/tasks", async (req, res) => {

    const title = typeof req.body.title === "string"
        ? req.body.title.trim()
        : "";

    const description = typeof req.body.description === "string"
        ? req.body.description.trim()
        : "";

    if (!title) {
        return res.status(400).json({
            error: "O título é obrigatório."
        });
    }

    if (title.length > 120 || description.length > 1000) {
        return res.status(400).json({
            error: "Limite de caracteres excedido."
        });
    }

    const { data, error } = await supabase
        .from("tasks")
        .insert({
            title: title,
            description: description,
            completed: false
        })
        .select()
        .single();

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    res.status(201).json(data);
});

// ======================================
// UPDATE - EDITAR TAREFA
// ======================================

app.patch("/api/tasks/:id", async (req, res) => {

    const updates = {};

    if (typeof req.body.title === "string") {
        updates.title = req.body.title.trim();
    }

    if (typeof req.body.description === "string") {
        updates.description = req.body.description.trim();
    }

    if (typeof req.body.completed === "boolean") {
        updates.completed = req.body.completed;
    }

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({
            error: "Nenhum campo válido foi enviado."
        });
    }

    if (updates.title !== undefined && !updates.title) {
        return res.status(400).json({
            error: "O título não pode ficar vazio."
        });
    }

    if (
        (updates.title || "").length > 120 ||
        (updates.description || "").length > 1000
    ) {
        return res.status(400).json({
            error: "Limite de caracteres excedido."
        });
    }

    const { data, error } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", req.params.id)
        .select()
        .maybeSingle();

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    if (!data) {
        return res.status(404).json({
            error: "Tarefa não encontrada."
        });
    }

    res.json(data);
});

// ======================================
// DELETE - EXCLUIR TAREFA
// ======================================

app.delete("/api/tasks/:id", async (req, res) => {

    const { data, error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", req.params.id)
        .select("id")
        .maybeSingle();

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    if (!data) {
        return res.status(404).json({
            error: "Tarefa não encontrada."
        });
    }

    res.status(204).send();
});

// ======================================
// ROTA DE TESTE
// ======================================

app.get("/", (req, res) => {

    res.json({
        message: "Task Manager API funcionando!"
    });

});

// Rota inexistente.
app.use((req, res) => {

    res.status(404).json({
        error: "Rota não encontrada."
    });

});

// Tratamento de erros.
app.use((err, req, res, next) => {

    console.error(err);

    res.status(500).json({
        error: "Erro interno do servidor."
    });

});

// Exporta para a Vercel.
module.exports = app;