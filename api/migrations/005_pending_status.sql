-- Ajout du statut 'pending' pour le workflow modération
ALTER TYPE property_status ADD VALUE IF NOT EXISTS 'pending';
