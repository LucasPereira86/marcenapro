-- Add new columns for complete client registration
alter table clients
add column if not exists cpf_cnpj text,
add column if not exists zip_code text,
add column if not exists street text,
add column if not exists number text,
add column if not exists neighborhood text,
add column if not exists state text,
add column if not exists complement text;
