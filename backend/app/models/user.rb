class User < ApplicationRecord
  has_secure_password
  has_many :sessions, dependent: :destroy
  has_many :projects, dependent: :destroy

  normalizes :first_name, with: ->(name) { name.strip }
  normalizes :email_address, with: ->(e) { e.strip.downcase }

  validates :first_name,
    presence: { message: "est requis" },
    length: { maximum: 60, message: "ne peut pas dépasser 60 caractères" }
  validates :email_address,
    presence: { message: "est requis" },
    uniqueness: { case_sensitive: false, message: "est déjà utilisé" },
    format: { with: URI::MailTo::EMAIL_REGEXP, message: "n’est pas valide" }
  validates :password,
    length: { minimum: 8, message: "doit contenir au moins 8 caractères" },
    if: -> { password.present? }
end
