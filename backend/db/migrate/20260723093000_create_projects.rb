class CreateProjects < ActiveRecord::Migration[8.1]
  def change
    create_table :projects do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false
      t.string :format_key, null: false
      t.string :format_label, null: false
      t.string :format_description, null: false
      t.integer :canvas_width, null: false
      t.integer :canvas_height, null: false
      t.string :background_color
      t.jsonb :content, null: false, default: {}

      t.timestamps
    end

    add_index :projects, [ :user_id, :updated_at ]
  end
end
