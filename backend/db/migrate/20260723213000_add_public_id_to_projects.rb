require "securerandom"

class AddPublicIdToProjects < ActiveRecord::Migration[8.1]
  class MigrationProject < ActiveRecord::Base
    self.table_name = "projects"
  end

  def up
    add_column :projects, :public_id, :string

    MigrationProject.reset_column_information
    MigrationProject.find_each do |project|
      project.update_columns(public_id: unique_public_id)
    end

    change_column_null :projects, :public_id, false
    add_index :projects, :public_id, unique: true
  end

  def down
    remove_column :projects, :public_id
  end

  private
    def unique_public_id
      loop do
        candidate = SecureRandom.alphanumeric(12)
        return candidate unless MigrationProject.exists?(public_id: candidate)
      end
    end
end
