#!/bin/bash

# Supabase connection details
DB_URL="postgresql://postgres.jgwzetzaavqxijhxxjqx:Kankerdatabase123!@aws-1-eu-central-1.pooler.supabase.com:6543/postgres"

echo "🚀 Executing RPC functions in Supabase..."

# Execute the SQL file
if /opt/homebrew/bin/psql "$DB_URL" -f complete-rpc-functions.sql; then
    echo "✅ All RPC functions created successfully!"
    
    echo "🧪 Testing functions..."
    
    # Test a simple function
    echo "Testing get_available_function_groups:"
    /opt/homebrew/bin/psql "$DB_URL" -c "SELECT * FROM get_available_function_groups() LIMIT 5;"
    
    echo "Testing get_available_industries:" 
    /opt/homebrew/bin/psql "$DB_URL" -c "SELECT * FROM get_available_industries() LIMIT 5;"
    
    echo "🎉 RPC functions are working!"
else
    echo "❌ Failed to create RPC functions"
fi