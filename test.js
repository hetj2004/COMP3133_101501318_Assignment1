// Simple test script for GraphQL API
const fetch = require('node-fetch');

const gql = async (query, variables = {}) => {
  const res = await fetch('http://localhost:4000/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
};

(async () => {
  try {
    console.log('signup');
    let resp = await gql(`
      mutation Signup($input: SignupInput!) {
        signup(input: $input) {
          token
          user { id username email }
        }
      }
    `, { input: { username: 'testuser', email: 'test@example.com', password: 'secret123' } });
    console.log(JSON.stringify(resp, null, 2));

    const token = resp.data.signup.token;

    console.log('login');
    resp = await gql(`
      query Login($usernameOrEmail: String!, $password: String!) {
        login(usernameOrEmail: $usernameOrEmail, password: $password) {
          token
          user { id username email }
        }
      }
    `, { usernameOrEmail: 'testuser', password: 'secret123' });
    console.log(JSON.stringify(resp, null, 2));

    console.log('add employee');
    resp = await gql(`
      mutation Add($input: EmployeeInput!) {
        addEmployee(input: $input) {
          id first_name last_name email salary
        }
      }
    `, { input: {
        first_name: 'John', last_name: 'Doe', email: 'john.doe@example.com',
        designation: 'Developer', salary: 2000, date_of_joining: '2023-01-01', department: 'IT'
      } });
    console.log(JSON.stringify(resp, null, 2));

    const empId = resp.data.addEmployee.id;

    console.log('get all');
    resp = await gql(`
      query { getAllEmployees { id email } }
    `);
    console.log(JSON.stringify(resp, null, 2));

    console.log('search by id');
    resp = await gql(`query($id: ID!){ getEmployeeById(id:$id){email}}`, { id: empId });
    console.log(JSON.stringify(resp, null, 2));

    console.log('update');
    resp = await gql(`
      mutation($id: ID!, $input: EmployeeInput!){ updateEmployee(id:$id,input:$input){id email salary}}
    `, { id: empId, input: { first_name:'John', last_name:'Smith', email: 'john.doe@example.com', designation:'Developer', salary:2500, date_of_joining:'2023-01-01', department:'IT' } });
    console.log(JSON.stringify(resp, null, 2));

    console.log('delete');
    resp = await gql(`mutation($id:ID!){ deleteEmployee(id:$id) }`, { id: empId });
    console.log(JSON.stringify(resp, null, 2));

  } catch (err) {
    console.error(err);
  }
})();
