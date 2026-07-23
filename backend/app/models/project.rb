class Project < ApplicationRecord
  FORMAT_KEYS = %w[square portrait story landscape custom].freeze
  IMAGE_CONTENT_TYPES = %w[image/jpeg image/png image/webp].freeze
  MAX_IMAGE_SIZE = 10.megabytes

  belongs_to :user
  has_one_attached :image, dependent: :purge_later
  has_one_attached :rendered_image, dependent: :purge_later

  normalizes :name, with: ->(name) { name.strip }

  validates :name, presence: true, length: { maximum: 60 }
  validates :format_key, inclusion: { in: FORMAT_KEYS }
  validates :format_label, presence: true, length: { maximum: 60 }
  validates :format_description, presence: true, length: { maximum: 120 }
  validates :canvas_width, :canvas_height,
    numericality: { only_integer: true, greater_than_or_equal_to: 100, less_than_or_equal_to: 10_000 }
  validates :background_color, format: { with: /\A#[0-9a-fA-F]{6}\z/ }, allow_blank: true

  validate :image_must_be_supported
  validate :rendered_image_must_be_png

  private
    def image_must_be_supported
      return unless image.attached?

      if !IMAGE_CONTENT_TYPES.include?(image.content_type)
        errors.add(:image, "doit être au format JPEG, PNG ou WebP")
      elsif image.byte_size > MAX_IMAGE_SIZE
        errors.add(:image, "ne peut pas dépasser 10 Mo")
    end
  end

  def rendered_image_must_be_png
    return unless rendered_image.attached?

    if rendered_image.content_type != "image/png"
      errors.add(:rendered_image, "doit être au format PNG")
    elsif rendered_image.byte_size > MAX_IMAGE_SIZE
      errors.add(:rendered_image, "ne peut pas dépasser 10 Mo")
    end
  end
end
